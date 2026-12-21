import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

declare function Module(metadata: {
  controllers?: readonly unknown[];
  providers?: readonly unknown[];
}): ClassDecorator;

@Module({
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class AppModule {}
