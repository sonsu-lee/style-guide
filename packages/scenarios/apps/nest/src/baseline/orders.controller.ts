import { OrdersService } from './orders.service';

declare function Controller(path?: string): ClassDecorator;
declare function Get(path?: string): MethodDecorator;

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  async findAll(): Promise<string[]> {
    return this.ordersService.findAll();
  }
}
