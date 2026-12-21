import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
export function openCatalog(path=':memory:'){
 const db=new DatabaseSync(path);
 db.exec(readFileSync(new URL('../../infra/schema.sql',import.meta.url),'utf8'));
 const insert=db.prepare('INSERT INTO catalog(id,source_id,type,title,region,start_date,end_date,description,image,updated) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(source_id) DO UPDATE SET type=excluded.type,title=excluded.title,region=excluded.region,start_date=excluded.start_date,end_date=excluded.end_date,description=excluded.description,image=excluded.image,updated=excluded.updated,visible=1');
 const sourceInsert=db.prepare("INSERT INTO tour_source(source_id,category,title_ko,address_ko,region_en,start_date,end_date,image_url,source_modified_on) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(source_id) DO UPDATE SET category=excluded.category,title_ko=excluded.title_ko,address_ko=excluded.address_ko,region_en=excluded.region_en,start_date=excluded.start_date,end_date=excluded.end_date,image_url=excluded.image_url,source_modified_on=excluded.source_modified_on,translation_status=CASE WHEN source_modified_on<>excluded.source_modified_on OR title_ko<>excluded.title_ko OR address_ko IS NOT excluded.address_ko OR region_en<>excluded.region_en OR category<>excluded.category OR start_date IS NOT excluded.start_date OR end_date IS NOT excluded.end_date OR image_url IS NOT excluded.image_url THEN 'pending' ELSE translation_status END,imported_at=CURRENT_TIMESTAMP WHERE excluded.source_modified_on>=tour_source.source_modified_on");
 function transact(rows,write){db.exec('BEGIN');try{for(const item of rows)write(item);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}}
 return {
  upsert(rows){transact(rows,x=>insert.run(x.id,x.sourceId??x.id,x.type,x.title,x.region,x.start??null,x.end??null,x.description??'',x.image??null,x.updated))},
  upsertSource(rows){transact(rows,x=>sourceInsert.run(x.sourceId,x.type,x.titleKo,x.addressKo??null,x.region,x.start??null,x.end??null,x.image??null,x.sourceModifiedAt??x.updated))},
  sourceAll(){return db.prepare('SELECT source_id AS sourceId,category AS type,title_ko AS titleKo,region_en AS region,source_modified_on AS sourceModifiedAt,translation_status AS translationStatus FROM tour_source ORDER BY source_id').all()},
  sourceCount(){return db.prepare('SELECT COUNT(*) AS count FROM tour_source').get().count},
  all(){return db.prepare('SELECT id,type,title,region,start_date AS start,end_date AS end,description,image,updated FROM catalog WHERE visible=1').all()},
  close(){db.close()}
 };
}
