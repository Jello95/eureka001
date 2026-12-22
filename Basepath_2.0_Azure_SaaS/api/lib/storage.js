'use strict';
const { AppError }=require('./model');
function makeStore(){
  const {BlobServiceClient}=require('@azure/storage-blob');
  if(!process.env.BASEPATH_STORAGE_CONNECTION_STRING)throw new AppError(503,'Cloud storage is not configured. Contact the pilot administrator.');
  const client=BlobServiceClient.fromConnectionString(process.env.BASEPATH_STORAGE_CONNECTION_STRING);
  const container=client.getContainerClient(process.env.BASEPATH_STORAGE_CONTAINER||'basepath-private');
  return {
    async read(key){
      try{const r=await container.getBlockBlobClient(key).download(); const chunks=[];let size=0;
        for await(const c of r.readableStreamBody){size+=c.length;if(size>500000)throw new AppError(500,'Saved workspace exceeds the supported size.');chunks.push(c);}
        return {value:JSON.parse(Buffer.concat(chunks).toString('utf8')),version:r.etag};
      }catch(e){if(e.statusCode===404&&e.code==='BlobNotFound')return {value:null,version:null};throw e;}
    },
    async write(key,value,version){
      const content=JSON.stringify(value);
      try{const r=await container.getBlockBlobClient(key).upload(content,Buffer.byteLength(content),{conditions:version?{ifMatch:version}:{ifNoneMatch:'*'},blobHTTPHeaders:{blobContentType:'application/json',blobCacheControl:'no-store'}});return r.etag;}
      catch(e){if([409,412].includes(e.statusCode))throw new AppError(409,'Workspace changed elsewhere. Reload before saving.');throw e;}
    },
    async remove(key,version){
      if(!version)return;
      try{await container.getBlockBlobClient(key).delete({conditions:{ifMatch:version},deleteSnapshots:'include'});}
      catch(e){if([404,409,412].includes(e.statusCode))throw new AppError(409,'Workspace changed elsewhere. Reload before deleting.');throw e;}
    }
  };
}
module.exports={makeStore};
