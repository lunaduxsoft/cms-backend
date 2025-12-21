import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { BadRequestException } from '@nestjs/common';
import { CreateWorkflowUserTatDto } from '../dto/create-workflow-user-tat.dto';
import { UpdateWorkflowUserTatDto } from '../dto/update-workflow-user-tat.dto';

type ValidatedUserLevelTat =
  | CreateWorkflowUserTatDto
  | UpdateWorkflowUserTatDto;

export async function validateUserLevelTat(
  userLevelTat: any[],
): Promise<ValidatedUserLevelTat[]> {
  const validationPromises = userLevelTat.map(async (userTat) => {
    const isUpdate = 'id' in userTat;
    const instance = isUpdate
      ? plainToInstance(UpdateWorkflowUserTatDto, userTat)
      : plainToInstance(CreateWorkflowUserTatDto, userTat);

    const errors = await validate(instance, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    if (errors.length > 0) {
      const validationMessages = errors.flatMap((error) => {
        return Object.values(error.constraints || {});
      });

      throw new BadRequestException(validationMessages);
    }

    return instance;
  });
  // run all validations in parallel --pratham
  return await Promise.all(validationPromises);
}
