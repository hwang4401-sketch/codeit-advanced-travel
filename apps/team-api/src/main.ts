import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { listenHost } from './runtime-config.js';
const port=Number(process.env.PORT??4100);
if (!Number.isInteger(port) || port<1 || port>65535) throw new Error('Invalid PORT');
const app=await NestFactory.create(AppModule,{abortOnError:false});
app.enableShutdownHooks();
await app.listen(port,listenHost(process.env));
