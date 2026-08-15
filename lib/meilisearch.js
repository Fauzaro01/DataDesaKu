const { MeiliSearch } = require('meilisearch');
const { logError, logPerformance } = require('../lib/logger');

let meiliClient = null;
const MEILI_INDEX = 'penduduk';

const getMeiliClient = () => {
  if (!meiliClient) {
    const host = process.env.MEILISEARCH_HOST || 'http://localhost:7700';
    const apiKey = process.env.MEILISEARCH_API_KEY || '';
    
    meiliClient = new MeiliSearch({
      host,
      apiKey: apiKey || undefined,
      timeout: 10000,
    });
  }
  return meiliClient;
};

const isMeiliSearchEnabled = () => {
  return !!process.env.MEILISEARCH_HOST;
};

/**
 * Initialize Meilisearch index for penduduk
 */
async function initializeIndex() {
  if (!isMeiliSearchEnabled()) {
    console.log('[Meilisearch] Disabled - MEILISEARCH_HOST not set');
    return false;
  }

  try {
    const client = getMeiliClient();
    
    // Check if index exists
    const indexes = await client.getIndexes();
    const exists = indexes.results.some(idx => idx.uid === MEILI_INDEX);
    
    if (!exists) {
      await client.createIndex(MEILI_INDEX, { primaryKey: 'id' });
      console.log(`[Meilisearch] Created index: ${MEILI_INDEX}`);
    }
    
    // Configure index settings
    const index = client.index(MEILI_INDEX);
    await index.updateSettings({
      searchableAttributes: [
        'nama',
        'nik',
        'alamat',
        'pekerjaan',
        'tempatLahir',
        'agama',
        'jenisKelamin',
      ],
      filterableAttributes: [
        'jenisKelamin',
        'agama',
        'statusPerkawinan',
        'pekerjaan',
        'deletedAt',
      ],
      sortableAttributes: [
        'nama',
        'createdAt',
        'tanggalLahir',
      ],
      pagination: {
        maxTotalHits: 1000,
      },
    });
    
    console.log('[Meilisearch] Index settings configured');
    return true;
  } catch (err) {
    logError(err, { context: 'Meilisearch initialization' });
    return false;
  }
}

/**
 * Transform Prisma penduduk to Meilisearch document
 */
function transformPenduduk(penduduk) {
  return {
    id: penduduk.id,
    nik: penduduk.nik,
    nama: penduduk.nama,
    alamat: penduduk.alamat,
    tempatLahir: penduduk.tempatLahir,
    tanggalLahir: penduduk.tanggalLahir?.toISOString?.() || penduduk.tanggalLahir,
    jenisKelamin: penduduk.jenisKelamin,
    agama: penduduk.agama,
    statusPerkawinan: penduduk.statusPerkawinan,
    pekerjaan: penduduk.pekerjaan,
    noTelepon: penduduk.noTelepon,
    namaAyah: penduduk.namaAyah,
    namaIbu: penduduk.namaIbu,
    uidKartu: penduduk.uidKartu,
    foto: penduduk.foto,
    userId: penduduk.userId,
    createdAt: penduduk.createdAt?.toISOString?.() || penduduk.createdAt,
    updatedAt: penduduk.updatedAt?.toISOString?.() || penduduk.updatedAt,
    deletedAt: penduduk.deletedAt?.toISOString?.() || penduduk.deletedAt,
  };
}

/**
 * Add or update a single penduduk document
 */
async function upsertPenduduk(penduduk) {
  if (!isMeiliSearchEnabled()) return false;
  
  try {
    const client = getMeiliClient();
    const index = client.index(MEILI_INDEX);
    const document = transformPenduduk(penduduk);
    
    await index.addDocuments([document]);
    return true;
  } catch (err) {
    logError(err, { context: 'Meilisearch upsertPenduduk', id: penduduk.id });
    return false;
  }
}

/**
 * Add multiple penduduk documents in batch
 */
async function bulkUpsertPenduduk(pendudukList) {
  if (!isMeiliSearchEnabled()) return false;
  
  try {
    const client = getMeiliClient();
    const index = client.index(MEILI_INDEX);
    const documents = pendudukList.map(transformPenduduk);
    
    // Process in batches of 1000
    const batchSize = 1000;
    for (let i = 0; i < documents.length; i += batchSize) {
      const batch = documents.slice(i, i + batchSize);
      await index.addDocuments(batch);
    }
    
    return true;
  } catch (err) {
    logError(err, { context: 'Meilisearch bulkUpsertPenduduk', count: pendudukList.length });
    return false;
  }
}

/**
 * Delete a penduduk document
 */
async function deletePenduduk(id) {
  if (!isMeiliSearchEnabled()) return false;
  
  try {
    const client = getMeiliClient();
    const index = client.index(MEILI_INDEX);
    await index.deleteDocument(id.toString());
    return true;
  } catch (err) {
    logError(err, { context: 'Meilisearch deletePenduduk', id });
    return false;
  }
}

/**
 * Search penduduk with advanced filters
 */
async function searchPenduduk({
  query = '',
  filters = [],
  sort = [],
  page = 1,
  limit = 20,
  attributesToRetrieve = ['*'],
} = {}) {
  if (!isMeiliSearchEnabled()) {
    return { hits: [], estimatedTotalHits: 0, page: 1, totalPages: 0 };
  }
  
  const startTime = Date.now();
  
  try {
    const client = getMeiliClient();
    const index = client.index(MEILI_INDEX);
    
    const searchParams = {
      q: query,
      filter: filters.length > 0 ? filters.join(' AND ') : undefined,
      sort: sort.length > 0 ? sort : undefined,
      page,
      limit: Math.min(limit, 100),
      attributesToRetrieve,
      showMatchesPosition: true,
      matchStrategy: 'all',
    };
    
    // Remove undefined values
    Object.keys(searchParams).forEach(key => {
      if (searchParams[key] === undefined) {
        delete searchParams[key];
      }
    });
    
    const result = await index.search('', searchParams);
    
    logPerformance('Meilisearch search', Date.now() - startTime, {
      query,
      filtersCount: filters.length,
      hits: result.hits.length,
      estimatedTotal: result.estimatedTotalHits,
    });
    
    return {
      hits: result.hits,
      estimatedTotalHits: result.estimatedTotalHits,
      page: result.page,
      totalPages: result.totalPages,
      processingTimeMs: result.processingTimeMs,
    };
  } catch (err) {
    logError(err, { context: 'Meilisearch search', query });
    return { hits: [], estimatedTotalHits: 0, page: 1, totalPages: 0 };
  }
}

/**
 * Get search suggestions/autocomplete
 */
async function getSuggestions(query, limit = 5) {
  if (!isMeiliSearchEnabled() || !query) return [];
  
  try {
    const client = getMeiliClient();
    const index = client.index(MEILI_INDEX);
    
    const result = await index.search(query, {
      limit,
      attributesToRetrieve: ['id', 'nama', 'nik', 'pekerjaan'],
      attributesToSearchOn: ['nama', 'nik', 'pekerjaan'],
    });
    
    return result.hits.map(hit => ({
      id: hit.id,
      nama: hit.nama,
      nik: hit.nik,
      pekerjaan: hit.pekerjaan,
      _matchesPosition: hit._matchesPosition,
    }));
  } catch (err) {
    logError(err, { context: 'Meilisearch suggestions', query });
    return [];
  }
}

/**
 * Get facet distribution for filters
 */
async function getFacets(facetNames = ['jenisKelamin', 'agama', 'statusPerkawinan', 'pekerjaan']) {
  if (!isMeiliSearchEnabled()) return {};
  
  try {
    const client = getMeiliClient();
    const index = client.index(MEILI_INDEX);
    
    const result = await index.search('', {
      facets: facetNames,
      limit: 0,
    });
    
    return result.facetDistribution;
  } catch (err) {
    logError(err, { context: 'Meilisearch facets' });
    return {};
  }
}

/**
 * Full reindex all penduduk from database
 */
async function fullReindex(prisma) {
  if (!isMeiliSearchEnabled()) return false;
  
  try {
    console.log('[Meilisearch] Starting full reindex...');
    const startTime = Date.now();
    
    // Get all non-deleted penduduk
    const allPenduduk = await prisma.penduduk.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        nik: true,
        nama: true,
        alamat: true,
        tempatLahir: true,
        tanggalLahir: true,
        jenisKelamin: true,
        agama: true,
        statusPerkawinan: true,
        pekerjaan: true,
        noTelepon: true,
        namaAyah: true,
        namaIbu: true,
        uidKartu: true,
        foto: true,
        userId: true,
        createdAt: true,
        updatedAt: true,
        deletedAt: true,
      },
    });
    
    console.log(`[Meilisearch] Reindexing ${allPenduduk.length} penduduk...`);
    
    await bulkUpsertPenduduk(allPenduduk);
    
    logPerformance('Meilisearch full reindex', Date.now() - startTime, {
      count: allPenduduk.length,
    });
    
    return true;
  } catch (err) {
    logError(err, { context: 'Meilisearch full reindex' });
    return false;
  }
}

/**
 * Get index stats
 */
async function getIndexStats() {
  if (!isMeiliSearchEnabled()) return { enabled: false };
  
  try {
    const client = getMeiliClient();
    const index = client.index(MEILI_INDEX);
    const stats = await index.getStats();
    
    return {
      enabled: true,
      numberOfDocuments: stats.numberOfDocuments,
      isIndexing: stats.isIndexing,
      fieldDistribution: stats.fieldDistribution,
    };
  } catch (err) {
    logError(err, { context: 'Meilisearch stats' });
    return { enabled: true, error: err.message };
  }
}

module.exports = {
  MEILI_INDEX,
  isMeiliSearchEnabled,
  initializeIndex,
  upsertPenduduk,
  bulkUpsertPenduduk,
  deletePenduduk,
  searchPenduduk,
  getSuggestions,
  getFacets,
  fullReindex,
  getIndexStats,
};