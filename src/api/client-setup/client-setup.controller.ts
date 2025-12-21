import { Body, Controller, Post } from '@nestjs/common';
import { ClientSetupService } from './client-setup.service';
import { ClientDetailsDto } from './dto/client-details.dto';

@Controller({ path: 'onboard-client' })
export class ClientSetupController {
  constructor(private readonly onboardClientService: ClientSetupService) {}

  @Post()
  async onboard(@Body() clientDetails: ClientDetailsDto) {
    return await this.onboardClientService.setupClient(clientDetails);
  }
}
