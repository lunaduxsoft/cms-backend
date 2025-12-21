import { BadRequestException } from '@nestjs/common';
import { SelectQueryBuilder } from 'typeorm';

export function applyReportConditions(
  qb: SelectQueryBuilder<any>,
  alias: string,
  conditions: any[],
) {
  if (!conditions || conditions.length === 0) return;

  let paramCount = 1;

  for (const cond of conditions) {
    const logical = (cond.logical_operator ?? 'AND').toUpperCase();
    const operator = cond.operator;
    const values = cond.values ?? [];
    const param = `p${paramCount++}`;

    if (cond.column_id && !cond.column_name) {
      const entityId = values[0];
      const levelId = cond.column_id;

      //const schema = qb.connection.options.schema;

      const sub = qb
        .subQuery()
        .select('cehm.case_id')
        .from('case_entity_hierarchy_mapping', 'cehm') // no schema prefix needed
        .where('cehm.entity_id = :entityId', { entityId })
        .andWhere('cehm.level_hierarchy_id = :levelId', { levelId })
        .getQuery();
      if (logical === 'OR') {
        qb.orWhere(`${alias}.id IN ${sub}`);
      } else {
        qb.andWhere(`${alias}.id IN ${sub}`);
      }
      continue;
    }

    if (cond.column_name) {
      const field = `${alias}.${cond.column_name}`;
      let sql = '';
      let params: any = {};
      console.log('ffffffield : ' + field);
      switch (operator) {
        // case 'EQUALS':
        //   sql = `${field} = :${param}`;
        //   params[param] = values[0];
        //   break;
        case 'EQUALS': {
          const isDateField =
            field.includes('created_at') ||
            field.includes('updated_at') ||
            field.includes('date');

          if (isDateField) {
            // Treat value as DATE, not TIMESTAMP
            const start = new Date(values[0]);
            start.setHours(0, 0, 0, 0);

            const end = new Date(start);
            end.setDate(end.getDate() + 1);

            sql = `${field} >= :${param}_start AND ${field} < :${param}_end`;

            params[`${param}_start`] = start.toISOString();
            params[`${param}_end`] = end.toISOString();
          } else {
            sql = `${field} = :${param}`;
            params[param] = values[0];
          }

          break;
        }

        case 'NOTEQUALS':
          sql = `${field} != :${param}`;
          params[param] = values[0];
          break;

        case 'CONTAINS':
          sql = `${field} ILIKE :${param}`;
          params[param] = `%${values[0]}%`;
          break;

        case 'NOT_CONTAINS':
          sql = `${field} NOT ILIKE :${param}`;
          params[param] = `%${values[0]}%`;
          break;

        case 'BETWEEN':
          sql = `${field} BETWEEN :${param}_a AND :${param}_b`;
          params[`${param}_a`] = values[0];
          params[`${param}_b`] = values[1];
          break;

        case 'IS_ANY_OF':
          sql = `${field} IN (:...${param})`;
          params[param] = values;
          break;

        case 'IS_NOT_ANY_OF':
          sql = `${field} NOT IN (:...${param})`;
          params[param] = values;
          break;
        case 'LAST_MONTH':
          sql = `
          ${field} >= date_trunc('month', CURRENT_DATE - INTERVAL '1 month')
         AND ${field} < date_trunc('month', CURRENT_DATE)`;
          break;
        case 'LAST_WEEK': {
          // ISO week: Monday → Sunday
          const now = new Date();

          const start = new Date(now);
          start.setDate(now.getDate() - ((now.getDay() + 6) % 7) - 7);
          start.setHours(0, 0, 0, 0);

          const end = new Date(start);
          end.setDate(start.getDate() + 7);

          sql = `${field} >= :start AND ${field} < :end`;
          params.start = start.toISOString();
          params.end = end.toISOString();
          break;
        }
        case 'THIS_WEEK': {
          const now = new Date();

          const start = new Date(now);
          start.setDate(now.getDate() - ((now.getDay() + 6) % 7)); // Monday
          start.setHours(0, 0, 0, 0);

          sql = `${field} >= :start AND ${field} <= :end`;
          params.start = start.toISOString();
          params.end = now.toISOString();
          break;
        }
        case 'THIS_MONTH': {
          const now = new Date();

          const start = new Date(now.getFullYear(), now.getMonth(), 1);
          start.setHours(0, 0, 0, 0);

          sql = `${field} >= :start AND ${field} <= :end`;
          params.start = start.toISOString();
          params.end = now.toISOString();
          break;
        }
        case 'TODAY': {
          const start = new Date();
          start.setHours(0, 0, 0, 0);

          const end = new Date();
          end.setHours(23, 59, 59, 999);

          sql = `${field} >= :start AND ${field} <= :end`;
          params.start = start.toISOString();
          params.end = end.toISOString();
          break;
        }
        case 'YESTERDAY': {
          const start = new Date();
          start.setDate(start.getDate() - 1);
          start.setHours(0, 0, 0, 0);

          const end = new Date(start);
          end.setHours(23, 59, 59, 999);

          sql = `${field} >= :start AND ${field} <= :end`;
          params.start = start.toISOString();
          params.end = end.toISOString();
          break;
        }
        case 'TILL_TODAY': {
          const end = new Date();
          end.setHours(23, 59, 59, 999);

          sql = `${field} <= :end`;
          params.end = end.toISOString();
          break;
        }
        case 'TILL_YESTERDAY': {
          const end = new Date();
          end.setDate(end.getDate() - 1);
          end.setHours(23, 59, 59, 999);

          sql = `${field} <= :end`;
          params.end = end.toISOString();
          break;
        }
        case 'NOT_BETWEEN': {
          sql = `(${field} < :start OR ${field} > :end)`;
          params.start = values[0];
          params.end = values[1];
          break;
        }
        case 'TODAY': {
          const start = new Date();
          start.setHours(0, 0, 0, 0);

          const end = new Date();
          end.setHours(23, 59, 59, 999);

          sql = `${field} >= :start AND ${field} <= :end`;
          params.start = start.toISOString();
          params.end = end.toISOString();
          break;
        }

        default:
          console.log('Unknown operator:', operator);
          continue;
      }

      if (logical === 'OR') qb.orWhere(sql, params);
      else qb.andWhere(sql, params);
    }
  }
}
