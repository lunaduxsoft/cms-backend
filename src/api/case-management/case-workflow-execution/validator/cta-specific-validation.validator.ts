import { BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { UserLevelCta } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { ExecuteCaseStepDto } from '../dto/execute-step.dto';

type CTAValidatorFn = (dto: ExecuteCaseStepDto) => string[];

const ctaValidationMap: Partial<Record<UserLevelCta, CTAValidatorFn>> = {
  [UserLevelCta.ASSIGN_USER]: (dto) => {
    const errors: string[] = [];
    if (!dto.case_user_level_id) {
      errors.push('case_user_level_id is required for ASSIGN_USER CTA.');
    }

    return errors;
  },

  [UserLevelCta.REASSIGN]: (dto) => {
    const errors: string[] = [];

    if (!dto.assign_to_user_id) {
      errors.push('assign_to_user_id is required for REASSIGNED CTA.');
    }

    if (!dto.case_user_level_id) {
      errors.push('case_user_level_id is required for REASSIGNED CTA.');
    }

    return errors;
  },
  // Add more CTA types here
};

export async function validateExecuteCaseStep(
  rawDto: any,
): Promise<ExecuteCaseStepDto> {
  const instance = plainToInstance(ExecuteCaseStepDto, rawDto);

  //   const errors = await validate(instance, {
  //     whitelist: true,
  //     forbidNonWhitelisted: true,
  //   });

  //   if (errors.length > 0) {
  //     const messages = errors.flatMap((e) => Object.values(e.constraints || {}));
  //     throw new BadRequestException(messages);
  //   }

  const ctaValidator = ctaValidationMap[instance.cta_type];
  if (ctaValidator) {
    const ctaErrors = ctaValidator(instance);
    if (ctaErrors.length > 0) {
      throw new BadRequestException(ctaErrors);
    }
  }

  return instance;
}
