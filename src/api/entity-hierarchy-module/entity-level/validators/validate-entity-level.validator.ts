import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { BadRequestException } from '@nestjs/common';
import { CreateEntityLevelDto } from '../dto/create-entity-level.dto';
import { UpdateEntityLevelDto } from '../dto/update-entity-level.dto';

type ValidatedEntityLevel = CreateEntityLevelDto | UpdateEntityLevelDto;

export async function validateEntityLevels(
  entityLevels: (CreateEntityLevelDto | UpdateEntityLevelDto)[],
): Promise<ValidatedEntityLevel[]> {
  const validationPromises = entityLevels.map(async (entityLevel) => {
    const isUpdate = 'id' in entityLevel;
    const instance = isUpdate
      ? plainToInstance(UpdateEntityLevelDto, entityLevel)
      : plainToInstance(CreateEntityLevelDto, entityLevel);

    const errors = await validate(instance, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    if (errors.length > 0) {
      const validationMessages = errors.flatMap((error) =>
        Object.values(error.constraints || {}),
      );
      throw new BadRequestException(validationMessages);
    }

    return instance;
  });

  // run all validations in parallel --pratham
  return await Promise.all(validationPromises);
}
