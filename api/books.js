import { searchPublicCatalog } from '../src/bookSearch.mjs';

// Same-origin Vercel endpoint avoids browser cross-origin restrictions.
// Only the book-title query is sent to public catalogs; no user history.
export default async function handler(req,res) {
  if(req.method !== 'GET') {res.setHeader('Allow','GET');return res.status(405).json({error:'Method not allowed'});}
  const q=typeof req.query.q==='string'?req.query.q.trim():'';
  if(q.length<2||q.length>160) return res.status(400).json({error:'Enter a valid book title'});
  try {
    const books=await searchPublicCatalog(q,undefined,process.env.GOOGLE_BOOKS_API_KEY||'');
    res.setHeader('Cache-Control','public, s-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({books});
  } catch {
    res.setHeader('Cache-Control','no-store');
    return res.status(503).json({error:'Book catalogs temporarily unavailable'});
  }
}
