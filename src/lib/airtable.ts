import Airtable from 'airtable';

if (!process.env.AIRTABLE_ACCESS_TOKEN) {
  throw new Error('AIRTABLE_ACCESS_TOKEN is not defined');
}

if (!process.env.AIRTABLE_BASE_ID) {
  throw new Error('AIRTABLE_BASE_ID is not defined');
}

Airtable.configure({
  apiKey: process.env.AIRTABLE_ACCESS_TOKEN,
});

const base = Airtable.base(process.env.AIRTABLE_BASE_ID);

export default base;
