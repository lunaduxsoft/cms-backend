import { OffsetPaginationDto } from 'src/common/dto/pagination-param/offset-pagination.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { SelectQueryBuilder } from 'typeorm';

export async function applyPaginationAndColumns<T>(
  queryBuilder: SelectQueryBuilder<T>,
  queryOptionsDto: QueryParamOptionsDto,
  entityName: string,
  options?: Partial<{
    skipCount: boolean;
    takeAll: boolean;
  }>,
): Promise<[T[], OffsetPaginationDto]> {
  if (!options?.takeAll) {
    queryBuilder.skip(queryOptionsDto.offset).take(queryOptionsDto.limit);
  }

  if (queryOptionsDto?.columns && queryOptionsDto.columns.length > 0) {
    queryBuilder.select(
      queryOptionsDto.columns.map((column) => `${entityName}.${column}`),
    );
  }

  const entities: T[] = await queryBuilder.getMany();

  let count = -1;

  if (!options?.skipCount) {
    count = await queryBuilder.getCount();
  }

  const metaDto = new OffsetPaginationDto(count, queryOptionsDto);

  return [entities, metaDto];
}
