import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSchema, graphql } from 'graphql';
import { createTeamDetailReader } from '../apps/api/team-detail.js';

// Executable local schema candidates, not the authoritative deployed schema.
const common = `
 titleKo: String! titleEn: String overviewKo: String overviewEn: String regionEn: String
 latitude: Float longitude: Float startDate: String endDate: String
`;
const stringSchema=buildSchema(`
 enum ContentCategory { Event Place }
 enum PublicNuriType { Type1 Type2 Type3 Type4 Unknown }
 type ContentImage { id: String! imageUrl: String! thumbnailUrl: String publicNuriType: PublicNuriType! sortOrder: Int! }
 type ContentDetail {
   id: String! category: ContentCategory! ${common}
   address: String usageHoursKo: String usageHoursEn: String feeKo: String feeEn: String
   closedDaysKo: String closedDaysEn: String homepageUrl: String isPrivate: Boolean!
   images: [ContentImage!]!
 }
 type Query { content(id: String!): ContentDetail }
`);
const integerSchema=buildSchema(`
 enum ContentCategory { EVENT PLACE }
 type Content { id: Int! category: ContentCategory! ${common}
   regionKo: String addressKo: String useTimeKo: String useFeeKo: String restDateKo: String homepage: String
 }
 type Query { content(id: Int!): Content }
`);
const record={titleKo:'가상 장소',titleEn:'Synthetic place',overviewKo:'예시 원문',overviewEn:'Synthetic description',regionEn:'Seoul',latitude:37.5,longitude:127};
function localGraphQL(schema, row, calls) {
  return async(_url,init)=>{
    const request=JSON.parse(init.body);
    const result=await graphql({schema,source:request.query,variableValues:request.variables,
      rootValue:{content:({id})=>{calls.push(id);return id===row.id?row:null;}}});
    return {ok:true,json:async()=>result};
  };
}
test('string ID profile executes on real GraphQL engine and handles missing records',async()=>{
  const calls=[];
  const row={...record,id:'source-15',category:'Place',isPrivate:false,images:[{id:'sample',imageUrl:'https://example.test/image.jpg',publicNuriType:'Type3',sortOrder:0}]};
  const read=createTeamDetailReader({profile:'string-id',endpoint:'http://localhost:4000/api/graphql',fetchImpl:localGraphQL(stringSchema,row,calls)});
  const value=await read('source-15','en');
  assert.equal(value.guide.summary,'Synthetic description');
  assert.equal(value.images[0].publicNuriType,'Type3');
  assert.equal(await read('absent'),null);
  assert.deepEqual(calls,['source-15','absent']);
});
test('integer ID profile executes typed variables against GraphQL schema',async()=>{
  const calls=[];
  const row={...record,id:15,category:'PLACE',regionKo:'서울',addressKo:'서울 예시로',useTimeKo:'10시'};
  const read=createTeamDetailReader({profile:'integer-id',endpoint:'http://localhost:4000/api/graphql',fetchImpl:localGraphQL(integerSchema,row,calls)});
  const value=await read('15','ko');
  assert.equal(value.guide.openingHours,'10시');
  assert.equal(value.region,'서울');
  assert.deepEqual(calls,[15]);
});
test('wrong schema fails GraphQL validation instead of accessing data or retrying',async()=>{
  const calls=[];
  const read=createTeamDetailReader({profile:'string-id',endpoint:'http://localhost:4000/api/graphql',fetchImpl:localGraphQL(integerSchema,{...record,id:15,category:'PLACE'},calls)});
  await assert.rejects(()=>read('15'),/contract error/);
  assert.deepEqual(calls,[]);
});
