import { plainToInstance } from 'class-transformer';
import { CreateUserLevelsDto } from '../dto/create-workflow-user-level.dto';
import { UpdateUserLevelsDto } from '../dto/update-workflow-user-level.dto';
import { validate } from 'class-validator';
import { BadRequestException } from '@nestjs/common';

type ValidatedUserLevel = CreateUserLevelsDto | UpdateUserLevelsDto;

export async function validateUserLevels(
  userLevels: any[],
): Promise<ValidatedUserLevel[]> {
  const validationPromises = userLevels.map(async (userLevel) => {
    const isUpdate = 'id' in userLevel;
    const instance = isUpdate
      ? plainToInstance(UpdateUserLevelsDto, userLevel)
      : plainToInstance(CreateUserLevelsDto, userLevel);

    const errors = await validate(instance, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    if (errors.length > 0) {
      const validationMessages = errors.flatMap((error) => {
        if (error.constraints && Object.keys(error.constraints).length > 0) {
          return Object.values(error.constraints);
        }

        return [`${error.property} is invalid or missing`];
      });

      throw new BadRequestException(validationMessages);
    }

    return instance;
  });
  // run all validations in parallel --pratham
  return await Promise.all(validationPromises);
}
