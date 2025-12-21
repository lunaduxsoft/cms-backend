import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { DataSource, ILike, In, Repository } from 'typeorm';
import { CountryEntity } from '../api/masters/country/entities/country.entity';
import { StateEntity } from '../api/masters/state/entities/state.entity';
import { stateList } from './json-data/state-list';
import { countryList } from './json-data/contry-list';
import { TimezoneEntity } from 'src/api/masters/timezone/entities/timezone.entity';
import { timezoneList } from './json-data/timezone-list';
import { RoleEntity } from 'src/api/teams/role/entities/role.entity';
import { IncidentTypeEntity } from 'src/api/masters/incident-type/entities/incident-type.entity';
import { CaseStatusEntity } from 'src/api/masters/case-status/entities/case-status.entity';
import { PriorityEntity } from 'src/api/masters/priority/entity/priority.entity';
import { TagEntity } from 'src/api/masters/tag/entities/tag.entity';
import { ImpactEntity } from 'src/api/masters/impact/entities/impact.entity';
import { CreateCountryDto } from 'src/api/masters/country/dto/create-country.dto';
import { validateOrReject } from 'class-validator';
import { CreateTimezoneDto } from 'src/api/masters/timezone/dto/create-timezone.dto';
import { roleList } from './json-data/role-list';
import { incidentTypeList } from './json-data/incident-type-list';
import { statusList } from './json-data/status-list';
import { priorityList } from './json-data/priority-list';
import { CreateCaseStatusDto } from 'src/api/masters/case-status/dto/create-case-status.dto';
import { CreatePriorityDto } from 'src/api/masters/priority/dto/create-priority.dto';
import { impactList } from './json-data/impact-list';
import { CreateImpactDto } from 'src/api/masters/impact/dto/create-impact.dto';
import { tagList } from './json-data/tag-list';
import { CreateTagDto } from 'src/api/masters/tag/dto/create-tag.dto';
import { CreateRoleDto } from 'src/api/teams/role/dto/create-role.dto';
import { CreateIncidentTypeDto } from 'src/api/masters/incident-type/dto/create-incident-type.dto';
import { FieldEntity } from 'src/api/forms-and-fields/fields/entites/field.entity';
import { CreateFieldDto } from 'src/api/forms-and-fields/fields/dto/create-field.dto';
import { fieldList } from './json-data/field-list';
import { FieldType } from 'src/constants/enums/form-fields.enum';
import { FieldOptionEntity } from 'src/api/forms-and-fields/fields/entites/field-option.entity';
import { SeedStateDto } from 'src/api/masters/state/dto/seed-state.dto';
import { EmailTemplateEntity } from 'src/api/email-template/entities/email-template.entity';
import { emailTemplateList } from './json-data/email-template-list';
import { SeedRoleDto } from 'src/api/teams/role/dto/see-role.dto';
import { SeedPermissionDto } from 'src/api/teams/permission/dto/seed-permission.dto';
import { PermissionEntity } from 'src/api/teams/permission/entities/permission.entity';
import { permissionsList } from 'src/api/teams/permission/json/permissions.json';
@Injectable()
export class SeederService {
  private readonly logger = new Logger(SeederService.name);

  constructor(private readonly dataSource: DataSource) {}

  async seedData() {
    const countryRepository: Repository<CountryEntity> =
      this.dataSource.getRepository(CountryEntity);
    const stateRepository: Repository<StateEntity> =
      this.dataSource.getRepository(StateEntity);
    const timezoneRepository: Repository<TimezoneEntity> =
      this.dataSource.getRepository(TimezoneEntity);
    const permissionRepository: Repository<PermissionEntity> =
      this.dataSource.getRepository(PermissionEntity);
    const roleRepository: Repository<RoleEntity> =
      this.dataSource.getRepository(RoleEntity);
    const incidentTypeRepository: Repository<IncidentTypeEntity> =
      this.dataSource.getRepository(IncidentTypeEntity);
    const statusRepository: Repository<CaseStatusEntity> =
      this.dataSource.getRepository(CaseStatusEntity);
    const priorityRepository: Repository<PriorityEntity> =
      this.dataSource.getRepository(PriorityEntity);
    const impactRepository: Repository<ImpactEntity> =
      this.dataSource.getRepository(ImpactEntity);
    const tagRepository: Repository<TagEntity> =
      this.dataSource.getRepository(TagEntity);
    const fieldRepository: Repository<FieldEntity> =
      this.dataSource.getRepository(FieldEntity);
    const fieldOptionRepository: Repository<FieldOptionEntity> =
      this.dataSource.getRepository(FieldOptionEntity);
    const emailTemplateRepository: Repository<EmailTemplateEntity> =
      this.dataSource.getRepository(EmailTemplateEntity);

    const seedTasks = [
      // this.seedPriority(priorityRepository),
      // this.seedImpact(impactRepository),
      // this.seedTag(tagRepository),
      // this.seedIncidentType(incidentTypeRepository),
      this.seedCountries(countryRepository),
      this.seedStates(stateRepository, countryRepository),
      this.seedTimezones(timezoneRepository),
      this.seedPermissions(permissionRepository),
      this.seedRoles(roleRepository),
      this.seedStatus(statusRepository),
      this.seedFields(fieldRepository, fieldOptionRepository),
      this.seedEmailTemplates(emailTemplateRepository),
    ];

    const results = await Promise.allSettled(seedTasks);
    const errors = results
      .filter((result) => result.status === 'rejected')
      .map(
        (result: PromiseRejectedResult) =>
          result.reason.message || result.reason,
      );

    if (errors.length > 0) {
      this.logger.error(`Seeding encountered errors: ${errors.join(', ')}`);
      throw new InternalServerErrorException(
        `Seeding encountered errors: ${errors.join(', ')}`,
      );
    }
  }

  public async seedCountries(countryRepository: Repository<CountryEntity>) {
    try {
      this.logger.log('Seeding Countries...');
      const existingCountries = await countryRepository.find();
      const existingCountryMap = new Map(
        existingCountries.map((country) => [country.name, country]),
      );

      const newCountries = countryList.filter(
        (country) => !existingCountryMap.has(country.name),
      );

      if (newCountries.length > 0) {
        for (const country of newCountries) {
          await validateOrReject(
            Object.assign(new CreateCountryDto(), country),
          );
        }
        const createdCountries = newCountries.map((country) =>
          countryRepository.create(country),
        );
        await countryRepository.insert(createdCountries);
        this.logger.log('Countries Seeded Successfully!');
      } else {
        this.logger.warn('No new countries to seed.');
      }
    } catch (error) {
      this.logger.error('Error seeding countries:', error);
      throw error;
    }
  }

  public async seedStates(
    stateRepository: Repository<StateEntity>,
    countryRepository: Repository<CountryEntity>,
  ) {
    try {
      this.logger.log('Seeding States...');
      const existingStates = await stateRepository.find();
      const existingStateMap = new Map(
        existingStates.map((state) => [state.name, state]),
      );

      const newStates: SeedStateDto[] = stateList.filter(
        (state) => !existingStateMap.has(state.name),
      );

      if (newStates.length > 0) {
        const statesToSave: StateEntity[] = [];
        for (const state of newStates) {
          const country = await countryRepository.findOne({
            where: { name: ILike(state.country_name) },
          });
          if (!country) {
            this.logger.warn(
              `Country not found for state: ${state.name}, skipping...`,
            );
            continue;
          }
          if (country) {
            statesToSave.push(stateRepository.create({ ...state, country }));
          } else {
            this.logger.warn(
              `Country not found for state: ${state.name}, skipping...`,
            );
          }
        }
        await stateRepository.insert(statesToSave);
        this.logger.log('States Seeded Successfully!');
      } else {
        this.logger.warn('No new states to seed.');
      }
    } catch (error) {
      this.logger.error('Error seeding states:', error);
      throw error;
    }
  }

  public async seedTimezones(timezoneRepository: Repository<TimezoneEntity>) {
    try {
      this.logger.log('Seeding Timezones...');
      const existingTimezones = await timezoneRepository.find();
      const existingTimezoneMap = new Map(
        existingTimezones.map((timezone) => [timezone.name, timezone]),
      );

      const newTimezones = timezoneList.filter(
        (timezone) => !existingTimezoneMap.has(timezone.name),
      );

      if (newTimezones.length > 0) {
        for (const timezone of newTimezones) {
          await validateOrReject(
            Object.assign(new CreateTimezoneDto(), timezone),
          );
        }

        const createdTimezones = newTimezones.map((timezone) =>
          timezoneRepository.create(timezone),
        );

        await timezoneRepository.insert(createdTimezones);
        this.logger.log('Timezones Seeded Successfully!');
      } else {
        this.logger.warn('No new timezones to seed.');
      }
    } catch (error) {
      this.logger.error('Error seeding timezones:', error);
      throw error;
    }
  }

  public async seedPermissions(
    permissionRepository: Repository<PermissionEntity>,
  ) {
    try {
      this.logger.log('Seeding Permission...');
      const existingRecords = await permissionRepository.find();
      const existingRecordsMap = new Map(
        existingRecords.map((permission) => [permission.key, permission]),
      );

      const seen = new Map<string, PermissionEntity>();
      const flattenedPermissions = [];

      for (const group of permissionsList) {
        for (const action of group.actions) {
          flattenedPermissions.push({
            parent: group.parent,
            child: group.child,
            type: action.type,
            name: action.name,
            description: action.description,
            key: action.key,
            is_dynamic: (action as any).is_dynamic ?? false,
          });
        }
      }

      const newRecords = flattenedPermissions.filter(
        (permission) => !existingRecordsMap.has(permission.key),
      );

      if (newRecords.length > 0) {
        for (const record of newRecords) {
          await validateOrReject(
            Object.assign(new SeedPermissionDto(), record),
          );
        }

        await permissionRepository.insert(newRecords);
        this.logger.log(`✅ Inserted ${newRecords.length} new permissions`);

        const fileKeys = new Set(flattenedPermissions.map((p) => p.key));
        const toDelete = existingRecords.filter(
          (permission) => !fileKeys.has(permission.key),
        );

        if (toDelete.length > 0) {
          const keysToDelete = toDelete.map((p) => p.key);
          await permissionRepository.delete({ key: In(keysToDelete) });
          this.logger.warn(
            `🧹 Deleted ${toDelete.length} obsolete permissions`,
          );
        }

        if (toDelete.length > 0) {
          const keysToDelete = toDelete.map((p) => p.key);
          await permissionRepository.delete({ key: In(keysToDelete) });
          this.logger.warn(
            `🗑️ Deleted ${toDelete.length} obsolete permission(s)`,
          );
        }
        const duplicatesToDelete = existingRecords.filter((record) => {
          if (seen.has(record.key)) return true;
          seen.set(record.key, record);
          return false;
        });

        if (duplicatesToDelete.length > 0) {
          const keysToDelete = duplicatesToDelete.map((r) => r.id);
          await permissionRepository.delete(keysToDelete);
          this.logger.warn(
            `🧹 Deleted ${duplicatesToDelete.length} duplicate permission(s) from DB.`,
          );
        }

        this.logger.log('Permission Seeded Successfully!');
      } else {
        this.logger.warn('No new permission to seed.');
      }
    } catch (error) {
      this.logger.error('Error seeding permission:', error);
      throw error;
    }
  }

  public async seedRoles(roleRepository: Repository<RoleEntity>) {
    try {
      this.logger.log('Seeding Roles...');
      const existingRecords = await roleRepository.find();
      const existingRecordsMap = new Map(
        existingRecords.map((record) => [record.name, record]),
      );

      const newRecords = roleList.filter(
        (record) => !existingRecordsMap.has(record.name),
      );

      if (newRecords.length > 0) {
        for (const record of newRecords) {
          await validateOrReject(Object.assign(new SeedRoleDto(), record));
        }
        const createdRecords = newRecords.map((record) =>
          roleRepository.create(record),
        );

        await roleRepository.insert(createdRecords);
        this.logger.log('Roles Seeded Successfully!');
      } else {
        this.logger.warn('No new roles to seed.');
      }
    } catch (error) {
      this.logger.error('Error seeding roles:', error);
      throw error;
    }
  }

  // public async seedIncidentType(
  //   incidentTypeRepository: Repository<IncidentTypeEntity>,
  // ) {
  //   try {
  //     this.logger.log('Seeding Incident Types...');
  //     const existingRecords = await incidentTypeRepository.find();
  //     const existingRecordsMap = new Map(
  //       existingRecords.map((record) => [record.name, record]),
  //     );

  //     const newRecords = incidentTypeList.filter(
  //       (record) => !existingRecordsMap.has(record.name),
  //     );

  //     if (newRecords.length > 0) {
  //       for (const record of newRecords) {
  //         await validateOrReject(
  //           Object.assign(new CreateIncidentTypeDto(), record),
  //         );
  //       }

  //       const createdRecords = newRecords.map((record) =>
  //         incidentTypeRepository.create(record),
  //       );

  //       await incidentTypeRepository.insert(createdRecords);
  //       this.logger.log('Incident Types Seeded Successfully!');
  //     } else {
  //       this.logger.warn('No new incident types to seed.');
  //     }
  //   } catch (error) {
  //     this.logger.error('Error seeding incident types:', error);
  //     throw error;
  //   }
  // }

  public async seedStatus(statusRepository: Repository<CaseStatusEntity>) {
    try {
      this.logger.log('Seeding Status...');
      const existingRecords = await statusRepository.find();
      const existingRecordsMap = new Map(
        existingRecords.map((record) => [record.name, record]),
      );

      const newRecords = statusList.filter(
        (record) => !existingRecordsMap.has(record.name),
      );

      if (newRecords.length > 0) {
        for (const record of newRecords) {
          await validateOrReject(
            Object.assign(new CreateCaseStatusDto(), record),
          );
        }

        const createdRecords = newRecords.map((record) =>
          statusRepository.create(record),
        );

        await statusRepository.insert(createdRecords);
        this.logger.log('Status Seeded Successfully!');
      } else {
        this.logger.warn('No new status to seed.');
      }
    } catch (error) {
      this.logger.error('Error seeding status:', error);
      throw error;
    }
  }

  // public async seedPriority(priorityRepository: Repository<PriorityEntity>) {
  //   try {
  //     this.logger.log('Seeding Priority...');
  //     const existingRecords = await priorityRepository.find();
  //     const existingRecordsMap = new Map(
  //       existingRecords.map((record) => [record.name, record]),
  //     );

  //     const newRecords = priorityList.filter(
  //       (record) => !existingRecordsMap.has(record.name),
  //     );

  //     if (newRecords.length > 0) {
  //       for (const record of newRecords) {
  //         await validateOrReject(
  //           Object.assign(new CreatePriorityDto(), record),
  //         );
  //       }

  //       const createdRecords = newRecords.map((record) =>
  //         priorityRepository.create(record),
  //       );
  //       await priorityRepository.insert(createdRecords);
  //       this.logger.log('Priority Seeded Successfully!');
  //     } else {
  //       this.logger.warn('No new priority to seed.');
  //     }
  //   } catch (error) {
  //     this.logger.error('Error seeding priority:', error);
  //     throw error;
  //   }
  // }

  // public async seedImpact(impactRepository: Repository<ImpactEntity>) {
  //   try {
  //     this.logger.log('Seeding Impact...');
  //     const existingRecords = await impactRepository.find();
  //     const existingRecordsMap = new Map(
  //       existingRecords.map((record) => [record.name, record]),
  //     );

  //     const newRecords = impactList.filter(
  //       (record) => !existingRecordsMap.has(record.name),
  //     );

  //     if (newRecords.length > 0) {
  //       for (const record of newRecords) {
  //         await validateOrReject(Object.assign(new CreateImpactDto(), record));
  //       }

  //       const createdRecords = newRecords.map((record) =>
  //         impactRepository.create(record),
  //       );
  //       await impactRepository.insert(createdRecords);
  //       this.logger.log('Impact Seeded Successfully!');
  //     } else {
  //       this.logger.warn('No new impact to seed.');
  //     }
  //   } catch (error) {
  //     this.logger.error('Error seeding impact:', error);
  //     throw error;
  //   }
  // }

  // public async seedTag(tagRepository: Repository<TagEntity>) {
  //   try {
  //     this.logger.log('Seeding Tags...');
  //     const existingRecords = await tagRepository.find();
  //     const existingRecordsMap = new Map(
  //       existingRecords.map((record) => [record.name, record]),
  //     );

  //     const newRecords = tagList.filter(
  //       (record) => !existingRecordsMap.has(record.name),
  //     );

  //     if (newRecords.length > 0) {
  //       for (const record of newRecords) {
  //         await validateOrReject(Object.assign(new CreateTagDto(), record));
  //       }

  //       const createdRecords = newRecords.map((record) =>
  //         tagRepository.create(record),
  //       );
  //       await tagRepository.insert(createdRecords);
  //       this.logger.log('Tags Seeded Successfully!');
  //     } else {
  //       this.logger.warn('No new tags to seed.');
  //     }
  //   } catch (error) {
  //     this.logger.error('Error seeding tags:', error);
  //     throw error;
  //   }
  // }

  public async seedFields(
    fieldRepository: Repository<FieldEntity>,
    fieldOptionRepository: Repository<FieldOptionEntity>,
  ) {
    try {
      this.logger.log('Seeding Fields (FMR 1)...');
      const existingRecords = await fieldRepository.find();
      const existingRecordsMap = new Map(
        existingRecords.map((record) => [record.name, record]),
      );

      const newRecords = fieldList.filter(
        (record) => !existingRecordsMap.has(record.name),
      );

      if (newRecords.length > 0) {
        for (const record of newRecords) {
          await validateOrReject(Object.assign(new CreateFieldDto(), record));
        }
        const createdFields = newRecords.map(
          ({ type, product_type, options, ...fieldData }) =>
            fieldRepository.create({
              ...fieldData,
              type: type as FieldType,
            }),
        );

        const insertedFields = await fieldRepository.insert(createdFields);

        const fieldIds = insertedFields.identifiers.map((idObj, index) => ({
          id: idObj.id,
          options: newRecords[index].options || [],
        }));

        // Insert field options if present
        const fieldOptionsToInsert = fieldIds.flatMap(({ id, options }) =>
          options.map((option) => ({
            field: { id },
            name: option,
          })),
        );

        if (fieldOptionsToInsert.length > 0) {
          await fieldOptionRepository.insert(fieldOptionsToInsert);
        }
        this.logger.log('Fields Seeded Successfully!');
      } else {
        this.logger.warn('No new fields to seed.');
      }
    } catch (error) {
      this.logger.error('Error seeding fields:', error);
      throw error;
    }
  }

  public async seedEmailTemplates(
    emailTemplateRepository: Repository<EmailTemplateEntity>,
  ) {
    try {
      this.logger.log('Seeding Email Templates...');
      const existingTemplates = await emailTemplateRepository.find({
        select: ['template_type'],
      });
      const existingTemplateTypes = existingTemplates.map(
        (template) => template.template_type,
      );

      const templatesToInsert = emailTemplateList.filter(
        (template) => !existingTemplateTypes.includes(template.template_type),
      );

      if (templatesToInsert.length > 0) {
        await emailTemplateRepository.insert(templatesToInsert);
        this.logger.log(
          `Successfully seeded ${templatesToInsert.length} email templates.`,
        );
      } else {
        this.logger.warn('No new email templates to seed.');
      }
    } catch (error) {
      this.logger.error('Error seeding email templates:', error);
      throw error;
    }
  }
}
