const agamaMap = {
  'Islam': 'ISLAM', 'Kristen': 'KRISTEN', 'Katolik': 'KATOLIK',
  'Hindu': 'HINDU', 'Buddha': 'BUDDHA', 'Konghucu': 'KONGHUCU',
  'ISLAM': 'ISLAM', 'KRISTEN': 'KRISTEN', 'KATOLIK': 'KATOLIK',
  'HINDU': 'HINDU', 'BUDDHA': 'BUDDHA', 'KONGHUCU': 'KONGHUCU',
};

const statusPerkawinanMap = {
  'Belum Kawin': 'BELUM_MENIKAH', 'Kawin': 'MENIKAH',
  'Cerai Hidup': 'CERAI_HIDUP', 'Cerai Mati': 'CERAI_MATI',
  'BELUM_MENIKAH': 'BELUM_MENIKAH', 'MENIKAH': 'MENIKAH',
  'CERAI_HIDUP': 'CERAI_HIDUP', 'CERAI_MATI': 'CERAI_MATI',
};

const normalizeAgama = (val) => agamaMap[val] || val?.toUpperCase() || val;
const normalizeStatusPerkawinan = (val) => statusPerkawinanMap[val] || val?.toUpperCase() || val;

module.exports = { normalizeAgama, normalizeStatusPerkawinan, agamaMap, statusPerkawinanMap };
