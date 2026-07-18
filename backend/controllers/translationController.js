const fs = require('fs/promises');
const path = require('path');

async function getTranslations(req, res) {
  const lang = req.params.lang;

  if (!['en', 'hi'].includes(lang)) {
    return res.status(404).json({ error: 'Translation file not found.' });
  }

  const filePath = path.join(__dirname, '..', '..', 'src', 'locales', `${lang}.json`);
  const file = await fs.readFile(filePath, 'utf8');
  res.type('json').send(file);
}

module.exports = { getTranslations };
