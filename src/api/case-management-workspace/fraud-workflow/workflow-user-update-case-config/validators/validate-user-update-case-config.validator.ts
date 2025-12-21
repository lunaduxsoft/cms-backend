import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { BadRequestException } from '@nestjs/common';
import { CreateUserUpdateCaseConfigDto } from '../dto/create-user-update-case-config.dto';
import { UpdateUserUpdateCaseConfigDto } from '../dto/update-user-update-case-config.dto';

type ValidatedUserCaseUpdateConfig =
  | CreateUserUpdateCaseConfigDto
  | UpdateUserUpdateCaseConfigDto;

export async function validateUserUpdateCaseConfig(
  userUpdateCaseConfig: any,
): Promise<ValidatedUserCaseUpdateConfig> {
  const isUpdate = 'id' in userUpdateCaseConfig;
  const instance = isUpdate
    ? plainToInstance(UpdateUserUpdateCaseConfigDto, userUpdateCaseConfig)
    : plainToInstance(CreateUserUpdateCaseConfigDto, userUpdateCaseConfig);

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
}
