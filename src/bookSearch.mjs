// Shared lookup for the browser and the Vercel API. No reading data is sent.
const DEMO_CATALOG = [
  {id:'sample-hobbit',title:'The Hobbit',author:'J. R. R. Tolkien',pages:310},
  {id:'sample-atomic',title:'Atomic Habits',author:'James Clear',pages:320},
  {id:'sample-prince',title:'The Little Prince',author:'Antoine de Saint-Exupery',pages:96},
  {id:'sample-harry',title:"Harry Potter and the Sorcerer's Stone",author:'J. K. Rowling',pages:309},
  {id:'sample-pride',title:'Pride and Prejudice',author:'Jane Austen',pages:279},
  {id:'sample-narnia',title:'The Lion, the Witch and the Wardrobe',author:'C. S. Lewis',pages:208},
  {id:'sample-dune',title:'Dune',author:'Frank Herbert',pages:412},
  {id:'sample-project',title:'Project Hail Mary',author:'Andy Weir',pages:496},
].map(b=>({...b,coverUrl:null,source:'Sample catalog'}));
const lookupCache = new Map();
const cleanQuery = q => String(q || '').trim().replace(/\s+/g, ' ').slice(0,160);
const validPageCount = n => Number.isInteger(n) && n > 0 ? n : null;
const safeImage = value => typeof value === 'string' && /^https?:\/\//i.test(value) ? value.replace(/^http:/i,'https:') : null;

async function fetchBookJSON(url, signal, timeout=5500) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  else signal?.addEventListener('abort', abort, {once:true});
  const timer = setTimeout(abort, timeout);
  try {
    const response = await fetch(url, {signal:controller.signal,headers:{Accept:'application/json'}});
    if (!response.ok) throw new Error('Catalog request failed: '+response.status);
    return await response.json();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort',abort);
  }
}

export async function searchPublicCatalog(query, signal, googleKey='') {
  const q=cleanQuery(query);
  if(q.length<2) return [];
  let answered=false, lastError;
  const library = async () => {
    const params=new URLSearchParams({title:q,fields:'key,title,author_name,number_of_pages_median,cover_i',limit:'8'});
    const data=await fetchBookJSON('https://openlibrary.org/search.json?'+params,signal);
    if (!Array.isArray(data.docs)) throw new Error('Unexpected Open Library response');
    return data.docs.filter(b=>typeof b.title==='string').map(b=>({
      id:'ol-'+(b.key||b.title),title:b.title,author:b.author_name?.[0]||'',pages:validPageCount(b.number_of_pages_median),
      coverUrl:b.cover_i?`https://covers.openlibrary.org/b/id/${b.cover_i}-M.jpg`:null,source:'Open Library'
    }));
  };
  const google = async () => {
    const params=new URLSearchParams({q,printType:'books',maxResults:'8'});
    if(googleKey) params.set('key',googleKey);
    const data=await fetchBookJSON('https://www.googleapis.com/books/v1/volumes?'+params,signal);
    if(!Array.isArray(data.items) && data.totalItems!==0) throw new Error('Unexpected Google Books response');
    return (data.items||[]).filter(b=>typeof b.volumeInfo?.title==='string').map(b=>({
      id:'gb-'+b.id,title:b.volumeInfo.title,author:b.volumeInfo.authors?.[0]||'',pages:validPageCount(b.volumeInfo.pageCount),
      coverUrl:safeImage(b.volumeInfo.imageLinks?.thumbnail||b.volumeInfo.imageLinks?.smallThumbnail),source:'Google Books'
    }));
  };
  for(const provider of [library,google]) {
    if(signal?.aborted) throw new DOMException('Aborted','AbortError');
    try {
      const books=await provider();
      answered=true;
      if(books.length) return books.slice(0,8);
    } catch(error) { lastError=error; }
  }
  if(signal?.aborted) throw new DOMException('Aborted','AbortError');
  if(answered) return [];
  throw lastError || new Error('Book search unavailable');
}

export async function lookupBooks(query, signal, {preview=false,proxy=false}={}) {
  const q=cleanQuery(query), key=q.toLowerCase();
  if(q.length<2) return {books:[],status:'idle'};
  const cached=lookupCache.get(key);
  if(cached && cached.expires>Date.now()) return cached.value;
  let books, unavailable=false;
  try {
    if(proxy) {
      try {
        const data=await fetchBookJSON('/api/books?'+new URLSearchParams({q}),signal,13000);
        if(!Array.isArray(data.books)) throw new Error('Unexpected lookup response');
        books=data.books;
      } catch(error) {
        if(signal?.aborted) throw error;
        // A local Vite dev server or older deployment may not have the API yet.
        books=await searchPublicCatalog(q,signal);
      }
    } else books=await searchPublicCatalog(q,signal);
  } catch(error) {
    if(signal?.aborted) throw error;
    unavailable=true; books=[];
  }
  if(signal?.aborted) throw new DOMException('Aborted','AbortError');
  if(books.length) {
    const value={books,status:'live'};
    if(lookupCache.size>=100) lookupCache.delete(lookupCache.keys().next().value);
    lookupCache.set(key,{expires:Date.now()+300000,value});
    return value;
  }
  if(preview) {
    const sample=DEMO_CATALOG.filter(b=>key.split(' ').every(word=>(b.title+' '+b.author).toLowerCase().includes(word)));
    if(sample.length) return {books:sample,status:unavailable?'sample-offline':'sample-no-match'};
  }
  return {books:[],status:unavailable?'offline':'empty'};
}
