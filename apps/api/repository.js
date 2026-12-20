import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
export function openCatalog(path=':memory:'){
 const db=new DatabaseSync(path);
 db.exec(readFileSync(new URL('../../infra/schema.sql',import.meta.url),'utf8'));
 const insert=db.prepare('INSERT INTO catalog(id,source_id,type,title,region,start_date,end_date,description,image,updated) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(source_id) DO UPDATE SET type=excluded.type,title=excluded.title,region=excluded.region,start_date=excluded.start_date,end_date=excluded.end_date,description=excluded.description,image=excluded.image,updated=excluded.updated,visible=1');
 return {upsert(rows){db.exec('BEGIN');try{for(const x of rows)insert.run(x.id,x.sourceId??x.id,x.type,x.title,x.region,x.start??null,x.end??null,x.description??'',x.image??null,x.updated);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}},all(){return db.prepare('SELECT id,type,title,region,start_date AS start,end_date AS end,description,image,updated FROM catalog WHERE visible=1').all()},close(){db.close()}};
}
