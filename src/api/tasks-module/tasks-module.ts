import { Module } from '@nestjs/common';
import { TaskListModule } from './task-list/task-list.module';
import { TasksModule } from './tasks/tasks.module';

@Module({
  imports: [TaskListModule, TasksModule],
})
export class TasksCoreModule {}
