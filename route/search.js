const express = require('express');
const router = express.Router();
const meilisearch = require('../lib/meilisearch');
const { apiLimiter, userLimiter } = require('../middleware/rateLimiter');
const { ValidationError } = require('../lib/errors');
const prisma = require('../lib/prisma');

// Apply rate limiting
router.use(apiLimiter);

// Advanced search endpoint using Meilisearch
router.get('/search/penduduk', userLimiter, async (req, res, next) => {
  try {
    if (!meilisearch.isMeiliSearchEnabled()) {
      // Fallback to database search if Meilisearch not configured
      return fallbackSearch(req, res, next);
    }

    const {
      q = '',           // Search query
      gender,           // jenisKelamin filter
      religion,         // agama filter
      marital,          // statusPerkawinan filter
      job,              // pekerjaan filter
      sort = 'nama:asc', // Sort field:direction
      page = 1,
      limit = 20,
      facets,           // Comma-separated facet names
    } = req.query;

    // Build filters
    const filters = [];
    if (gender) filters.push(`jenisKelamin = "${gender}"`);
    if (religion) filters.push(`agama = "${religion}"`);
    if (marital) filters.push(`statusPerkawinan = "${marital}"`);
    if (job) filters.push(`pekerjaan = "${job}"`);
    // Always filter out soft-deleted
    filters.push('deletedAt IS NULL');

    // Parse sort
    const [sortField, sortDir] = sort.split(':');
    const validSortFields = ['nama', 'createdAt', 'tanggalLahir', 'nik'];
    const validSortDirs = ['asc', 'desc'];
    const sortArray = validSortFields.includes(sortField) && validSortDirs.includes(sortDir)
      ? [`${sortField}:${sortDir}`]
      : ['nama:asc'];

    // Parse facets
    const facetNames = facets ? facets.split(',') : ['jenisKelamin', 'agama', 'statusPerkawinan', 'pekerjaan'];

    const result = await meilisearch.searchPenduduk({
      query: q,
      filters,
      sort: sortArray,
      page: parseInt(page),
      limit: Math.min(parseInt(limit), 100),
      attributesToRetrieve: ['id', 'nik', 'nama', 'alamat', 'jenisKelamin', 'agama', 'pekerjaan', 'foto', 'createdAt'],
    });

    // Get facets if requested
    let facetDistribution = {};
    if (facets || true) {
      const facetsResult = await meilisearch.getFacets(facetNames);
      facetDistribution = facetsResult;
    }

    res.json({
      success: true,
      data: {
        hits: result.hits,
        pagination: {
          page: result.page,
          limit: parseInt(limit),
          total: result.estimatedTotalHits,
          totalPages: result.totalPages,
        },
        facets: facetDistribution,
        query: q,
        filters: {
          gender,
          religion,
          marital,
          job,
        },
        sort,
      },
      source: 'meilisearch',
    });
  } catch (error) {
    // Fallback to database search on error
    fallbackSearch(req, res, next);
  }
});

// Fallback to database search if Meilisearch unavailable
async function fallbackSearch(req, res, next) {
  try {
    const {
      q = '',           // Search query
      gender,
      religion,
      marital,
      job,
      sort = 'nama_asc',
      page = 1,
      limit = 20,
    } = req.query;

    const where = { deletedAt: null };

    if (q) {
      where.OR = [
        { nama: { contains: q } },
        { nik: { contains: q } },
        { alamat: { contains: q } },
        { pekerjaan: { contains: q } },
      ];
    }

    if (gender) where.jenisKelamin = gender;
    if (religion) where.agama = religion;
    if (marital) where.statusPerkawinan = marital;
    if (job) where.pekerjaan = { contains: job };

    const orderBy = (() => {
      const [field, dir] = sort.split('_');
      const validFields = ['nama', 'createdAt', 'tanggalLahir', 'nik'];
      const validDirs = ['asc', 'desc'];
      if (validFields.includes(field) && validDirs.includes(dir)) {
        return { [field]: dir };
      }
      return { nama: 'asc' };
    })();

    const [penduduk, total] = await Promise.all([
      prisma.penduduk.findMany({
        where,
        select: {
          id: true,
          nik: true,
          nama: true,
          alamat: true,
          jenisKelamin: true,
          agama: true,
          pekerjaan: true,
          foto: true,
          createdAt: true,
        },
        orderBy,
        skip: (parseInt(page) - 1) * parseInt(limit),
        take: Math.min(parseInt(limit), 100),
      }),
      prisma.penduduk.count({ where }),
    ]);

    const totalPages = Math.ceil(total / parseInt(limit));

    res.json({
      success: true,
      data: {
        hits: penduduk,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages,
        },
        query: q,
        filters: { gender, religion, marital, job },
        sort,
      },
      source: 'database',
    });
  } catch (error) {
    next(error);
  }
}

// Search suggestions/autocomplete
router.get('/search/suggestions', userLimiter, async (req, res, next) => {
  try {
    const { q = '', limit = 5 } = req.query;

    if (!q || q.length < 2) {
      return res.json({ success: true, data: [] });
    }

    let suggestions = [];
    if (meilisearch.isMeiliSearchEnabled()) {
      suggestions = await meilisearch.getSuggestions(q, parseInt(limit));
    } else {
      // Fallback to database
      const results = await prisma.penduduk.findMany({
        where: {
          deletedAt: null,
          OR: [
            { nama: { contains: q } },
            { nik: { contains: q } },
            { pekerjaan: { contains: q } },
          ],
        },
        select: { id: true, nama: true, nik: true, pekerjaan: true },
        take: parseInt(limit),
      });
      suggestions = results;
    }

    res.json({ success: true, data: suggestions });
  } catch (error) {
    next(error);
  }
});

// Get facets for filter UI
router.get('/search/facets', userLimiter, async (req, res, next) => {
  try {
    const { facets = 'jenisKelamin,agama,statusPerkawinan,pekerjaan' } = req.query;
    const facetNames = facets.split(',');

    let facetDistribution = {};
    if (meilisearch.isMeiliSearchEnabled()) {
      facetDistribution = await meilisearch.getFacets(facetNames);
    } else {
      // Fallback to database aggregations
      const [genderStats, agamaStats, maritalStats, jobStats] = await Promise.all([
        prisma.penduduk.groupBy({ by: ['jenisKelamin'], where: { deletedAt: null }, _count: true }),
        prisma.penduduk.groupBy({ by: ['agama'], where: { deletedAt: null }, _count: true }),
        prisma.penduduk.groupBy({ by: ['statusPerkawinan'], where: { deletedAt: null }, _count: true }),
        prisma.penduduk.groupBy({ by: ['pekerjaan'], where: { deletedAt: null }, _count: true, orderBy: { _count: { pekerjaan: 'desc' } }, take: 20 }),
      ]);
      facetDistribution = {
        jenisKelamin: genderStats,
        agama: agamaStats,
        statusPerkawinan: maritalStats,
        pekerjaan: jobStats,
      };
    }

    res.json({ success: true, data: facetDistribution });
  } catch (error) {
    next(error);
  }
});

// Reindex endpoint (admin only)
router.post('/search/reindex', async (req, res, next) => {
  try {
    // Check if user is admin (this would be done via middleware in real app)
    const { user } = req;
    if (!user || user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }

    if (!meilisearch.isMeiliSearchEnabled()) {
      return res.status(503).json({ success: false, message: 'Meilisearch not configured' });
    }

    const success = await meilisearch.fullReindex(prisma);
    
    if (success) {
      res.json({ success: true, message: 'Reindex completed successfully' });
    } else {
      res.status(500).json({ success: false, message: 'Reindex failed' });
    }
  } catch (error) {
    next(error);
  }
});

// Get search index stats
router.get('/search/stats', userLimiter, async (req, res, next) => {
  try {
    const stats = await meilisearch.getIndexStats();
    res.json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
});

module.exports = router;