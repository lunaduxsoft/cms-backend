import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';
import { SeederService } from './seeder/seeder.service';

async function bootstrap() {
  const logger = new Logger('Seeder');
  let appContext;

  try {
    logger.log('Initializing Seeder...');

    // Creating application context (without starting the HTTP server)
    appContext = await NestFactory.createApplicationContext(AppModule);

    // Retrieve the global DataSource from the app context
    // const dataSource = appContext.get(DataSource);
    // Making a new instance of  SeederService
    // const seederService = new SeederService(dataSource);

    const seederService = appContext.get(SeederService);

    // Running the seeding process
    await seederService.seedData();

    logger.log('Seeding completed successfully.');
  } catch (error) {
    logger.error('Seeding failed:', error);
    process.exit(1);
  } finally {
    if (appContext) {
      logger.log('Closing application context...');
      await appContext.close(); // Ensures DB connection is properly closed
    }
    process.exit(0); // Clean exit
  }
}
bootstrap();
