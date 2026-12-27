import {validateTourPoint} from '../../packages/shared/geo.js';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {sourceRevision,prepareTranslation,reviewToken} from './tour-translation.js';
export function openCatalog(path=':memory:'){
 const db=new DatabaseSync(path);
 db.exec('PRAGMA foreign_keys=ON');
 db.exec(readFileSync(new URL('../../infra/schema.sql',import.meta.url),'utf8'));
 const insert=db.prepare('INSERT INTO catalog(id,source_id,type,title,region,start_date,end_date,description,image,updated) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(source_id) DO UPDATE SET type=excluded.type,title=excluded.title,region=excluded.region,start_date=excluded.start_date,end_date=excluded.end_date,description=excluded.description,image=excluded.image,updated=excluded.updated,visible=1');
 const sourceInsert=db.prepare("INSERT INTO tour_source(source_id,category,title_ko,address_ko,region_en,start_date,end_date,image_url,source_modified_on) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(source_id) DO UPDATE SET category=excluded.category,title_ko=excluded.title_ko,address_ko=excluded.address_ko,region_en=excluded.region_en,start_date=excluded.start_date,end_date=excluded.end_date,image_url=excluded.image_url,source_modified_on=excluded.source_modified_on,translation_status=CASE WHEN source_modified_on<>excluded.source_modified_on OR title_ko<>excluded.title_ko OR address_ko IS NOT excluded.address_ko OR region_en<>excluded.region_en OR category<>excluded.category OR start_date IS NOT excluded.start_date OR end_date IS NOT excluded.end_date OR image_url IS NOT excluded.image_url THEN 'pending' ELSE translation_status END,imported_at=CURRENT_TIMESTAMP WHERE excluded.source_modified_on>=tour_source.source_modified_on");
 const selectSource=db.prepare('SELECT source_id AS sourceId,category AS type,title_ko AS titleKo,address_ko AS addressKo,region_en AS region,start_date AS start,end_date AS end,image_url AS image,source_modified_on AS sourceModifiedAt,translation_status AS translationStatus FROM tour_source WHERE source_id=?');
 const selectLocation=db.prepare('SELECT source_revision AS sourceRevision, latitude, longitude, review_token AS reviewToken, review_status AS reviewStatus FROM tour_location WHERE source_id=?');
 const saveLocation=db.prepare("INSERT INTO tour_location(source_id,source_revision,latitude,longitude,review_token,review_status) VALUES(?,?,?,?,?,'pending') ON CONFLICT(source_id) DO UPDATE SET source_revision=excluded.source_revision,latitude=excluded.latitude,longitude=excluded.longitude,review_token=excluded.review_token,review_status='pending',reviewed_at=NULL");
 const removeLocation=db.prepare('DELETE FROM tour_location WHERE source_id=?');
 const selectDraft=db.prepare('SELECT source_revision AS sourceRevision,review_token AS reviewToken,title_en AS titleEn,review_status AS reviewStatus FROM tour_translation WHERE source_id=?');
 const saveDraft=db.prepare("INSERT INTO tour_translation(source_id,source_revision,review_token,title_en,review_status) VALUES(?,?,?,?,'draft') ON CONFLICT(source_id) DO UPDATE SET source_revision=excluded.source_revision,review_token=excluded.review_token,title_en=excluded.title_en,review_status='draft',reviewed_at=NULL");
 const setStatus=db.prepare('UPDATE tour_source SET translation_status=? WHERE source_id=?');
 function transaction(work){db.exec('BEGIN IMMEDIATE');try{const result=work();db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}}
 function transact(rows,write){return transaction(()=>{for(const item of rows)write(item)})}
 function sourceFor(id){const source=selectSource.get(id);if(!source)throw new Error('Unknown source');return source}
 function draftFor(id){const draft=selectDraft.get(id);if(!draft)throw new Error('Translation draft not found');return draft}

 return {
  upsert(rows){transact(rows,x=>insert.run(x.id,x.sourceId??x.id,x.type,x.title,x.region,x.start??null,x.end??null,x.description??'',x.image??null,x.updated))},
  upsertSource(rows){transact(rows,x=>{
   const version=x.sourceModifiedAt??x.updated;
   const prior=selectSource.get(x.sourceId);
   if(prior && prior.sourceModifiedAt>version)return;
   sourceInsert.run(x.sourceId,x.type,x.titleKo,x.addressKo??null,x.region,x.start??null,x.end??null,x.image??null,version);
   const revision=sourceRevision(sourceFor(x.sourceId));
   const point=validateTourPoint(x.coordinates);
   const existing=selectLocation.get(x.sourceId);
   if(!point){removeLocation.run(x.sourceId);return;}
   if(existing && existing.sourceRevision===revision && existing.latitude===point.latitude && existing.longitude===point.longitude)return;
   saveLocation.run(x.sourceId,revision,point.latitude,point.longitude,randomUUID());
  })},
  locationSource(id){const source=sourceFor(id);return {sourceId:id,sourceRevision:sourceRevision(source),location:selectLocation.get(id)??null}},
  approveLocation(id,token){return transaction(()=>{
   const source=sourceFor(id),location=selectLocation.get(id);
   if(!location||location.reviewStatus!=='pending'||location.reviewToken!==token||location.sourceRevision!==sourceRevision(source))throw new Error('Location or source changed; review again');
   db.prepare("UPDATE tour_location SET review_status='approved',reviewed_at=CURRENT_TIMESTAMP WHERE source_id=?").run(id);
   return selectLocation.get(id);
  })},
  sourceAll(){return db.prepare('SELECT source_id AS sourceId,category AS type,title_ko AS titleKo,region_en AS region,source_modified_on AS sourceModifiedAt,translation_status AS translationStatus FROM tour_source ORDER BY source_id').all()},
  sourceCount(){return db.prepare('SELECT COUNT(*) AS count FROM tour_source').get().count},
  translationSource(id){const source=sourceFor(id);return {...source,sourceRevision:sourceRevision(source),draft:selectDraft.get(id)??null}},
  saveTranslation(id,input){return transaction(()=>{
   const source=sourceFor(id);
   const draft=prepareTranslation(source,input);
   const token=reviewToken(draft.sourceRevision,draft.titleEn,randomUUID());
   saveDraft.run(id,draft.sourceRevision,token,draft.titleEn);
   setStatus.run('pending',id);
   return draftFor(id);
  })},
  approveTranslation(id,expectedReviewToken){return transaction(()=>{
   const source=sourceFor(id),draft=draftFor(id);
   if(draft.reviewToken!==expectedReviewToken || draft.sourceRevision!==sourceRevision(source)) throw new Error('Translation or source changed; review again');
   if(draft.reviewStatus!=='draft')throw new Error('Translation is not a draft');
   db.prepare("UPDATE tour_translation SET review_status='approved',reviewed_at=CURRENT_TIMESTAMP WHERE source_id=?").run(id);
   setStatus.run('translated',id);
   return draftFor(id);
  })},
  reviewedTourAll(){
   const rows=db.prepare("SELECT source_id FROM tour_source WHERE translation_status='translated' ORDER BY source_id").all();
   return rows.flatMap(({source_id:id})=>{
    const source=sourceFor(id),draft=selectDraft.get(id);
    if(source.translationStatus!=='translated'||!draft||draft.reviewStatus!=='approved'||draft.sourceRevision!==sourceRevision(source)) return [];
    // Images and descriptions need their own verified fields before publication.
    const location=selectLocation.get(id);
    const point=location?.reviewStatus==='approved' && location.sourceRevision===sourceRevision(source) ? validateTourPoint(location) : null;
    return [{id:'tour-'+id,type:source.type,title:draft.titleEn,titleKo:source.titleKo,region:source.region,start:source.start,end:source.end,description:'',descriptionKo:'',image:null,updated:source.sourceModifiedAt.slice(0,10),coordinates:point,coordinateSource:point?'reviewed-tourapi':null}];
   });
  },
  all(){return db.prepare('SELECT id,type,title,region,start_date AS start,end_date AS end,description,image,updated FROM catalog WHERE visible=1').all()},
  close(){db.close()}
 };
}
