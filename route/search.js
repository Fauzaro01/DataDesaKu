const express = require('express');
const router = express.Router();
const meilisearch = require('../lib/meilisearch');
const { apiLimiter, userLimiter } = require('../middleware/rateLimiter');
const { ValidationError } = require('../lib/errors');
const prisma = require('../lib/prisma');
const { ensureAuthenticated, ensureAdmin } = require('../config/passport');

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

    // Prevent type confusion - ensure query parameters are strings
    const query = Array.isArray(q) ? q[0] : q;
    const genderStr = Array.isArray(gender) ? gender[0] : gender;
    const religionStr = Array.isArray(religion) ? religion[0] : religion;
    const maritalStr = Array.isArray(marital) ? marital[0] : marital;
    const jobStr = Array.isArray(job) ? job[0] : job;
    const sortStr = Array.isArray(sort) ? sort[0] : sort;
    const pageNum = Array.isArray(page) ? parseInt(page[0]) : parseInt(page);
    const limitNum = Array.isArray(limit) ? parseInt(limit[0]) : parseInt(limit);
    const facetsStr = Array.isArray(facets) ? facets[0] : facets;

    // Build filters
    const filters = [];
    if (genderStr) filters.push(`jenisKelamin = "${genderStr}"`);
    if (religionStr) filters.push(`agama = "${religionStr}"`);
    if (maritalStr) filters.push(`statusPerkawinan = "${maritalStr}"`);
    if (jobStr) filters.push(`pekerjaan = "${jobStr}"`);
    // Always filter out soft-deleted
    filters.push('deletedAt IS NULL');

    // Parse sort
    const [sortField, sortDir] = sortStr.split(':');
    const validSortFields = ['nama', 'createdAt', 'tanggalLahir', 'nik'];
    const validSortDirs = ['asc', 'desc'];
    const sortArray = validSortFields.includes(sortField) && validSortDirs.includes(sortDir)
      ? [`${sortField}:${sortDir}`]
      : ['nama:asc'];

    // Parse facets
    const facetNames = facets ? facets.split(',') : ['jenisKelamin', 'agama', 'statusPerkawinan', 'pekerjaan'];

    const result = await meilisearch.searchPenduduk({
      query: query,
      filters,
      sort: sortArray,
      page: pageNum,
      limit: Math.min(limitNum, 100),
      attributesToRetrieve: ['id', 'nik', 'nama', 'alamat', 'jenisKelamin', 'agama', 'pekerjaan', 'foto', 'createdAt'],
    });

    // Get facets if requested
    let facetDistribution = {};
    if (facets) {
      const facetsResult = await meilisearch.getFacets(facetNames);
      facetDistribution = facetsResult;
    } else {
      // Default facets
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

    // Prevent type confusion - ensure q is a string
    const query = Array.isArray(q) ? q[0] : q;
    if (!query || typeof query !== 'string' || query.length < 2) {
      return res.json({ success: true, data: [] });
    }

    const qStr = query;

    let suggestions = [];
    if (meilisearch.isMeiliSearchEnabled()) {
      suggestions = await meilisearch.getSuggestions(qStr, parseInt(limit));
    } else {
      // Fallback to database
      const results = await prisma.penduduk.findMany({
        where: {
          deletedAt: null,
          OR: [
            { nama: { contains: qStr } },
            { nik: { contains: qStr } },
            { pekerjaan: { contains: qStr } },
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
router.post('/search/reindex', ensureAuthenticated, ensureAdmin, userLimiter, async (req, res, next) => {
  try {
    // Check if user is admin
    if (!req.user || req.user.role !== 'ADMIN') {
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