import { Controller, Get, Inject, Module, ServiceUnavailableException } from '@nestjs/common';
import { Args, Query, Resolver, GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { CatalogRepository } from './catalog.js';
import { typeDefs } from './schema.js';

@Resolver()
class CatalogResolver {
  constructor(@Inject(CatalogRepository) private readonly catalog: CatalogRepository) {}
  @Query('events')
  events(@Args() args: Parameters<CatalogRepository['events']>[0]) {
    return this.catalog.events(args);
  }
  @Query('places')
  places(@Args() args: Parameters<CatalogRepository['places']>[0]) {
    return this.catalog.places(args);
  }
  @Query('content')
  content(@Args('id') id: string) { return this.catalog.detail(id); }
}
@Controller()
class HealthController {
  constructor(@Inject(CatalogRepository) private readonly catalog: CatalogRepository) {}
  @Get('health')
  async health() {
    try { await this.catalog.ready(); return { status:'ok' }; }
    catch { throw new ServiceUnavailableException('Catalog unavailable'); }
  }
}
@Module({
  imports:[GraphQLModule.forRoot<ApolloDriverConfig>({
    driver:ApolloDriver, typeDefs, path:'/api/graphql', introspection:false,
    includeStacktraceInErrorResponses:false,
  })],
  controllers:[HealthController],
  providers:[CatalogRepository,CatalogResolver],
})
export class AppModule {}
