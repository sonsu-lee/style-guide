declare function Injectable(): ClassDecorator;

@Injectable()
export class OrdersService {
  findAll(): Promise<string[]> {
    return Promise.resolve([]);
  }
}
