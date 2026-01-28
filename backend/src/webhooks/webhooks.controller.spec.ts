import { Test, TestingModule } from '@nestjs/testing';
import { WebhooksController } from './webhooks.controller';
import { WebhooksService } from './webhooks.service';

describe('WebhooksController', () => {
  let controller: WebhooksController;
  let service: WebhooksService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [WebhooksController],
      providers: [
        {
          provide: WebhooksService,
          useValue: {
            handleMailgun: jest.fn().mockResolvedValue({ jobId: 'job-abc' }),
          },
        },
      ],
    }).compile();

    controller = module.get<WebhooksController>(WebhooksController);
    service = module.get<WebhooksService>(WebhooksService);
  });

  it('should accept mailgun payload and return accepted status', async () => {
    const payload = { message: { headers: { subject: 'DATA_2026' } } };
    const headers = { host: 'example' };

    const res = await controller.mailgun(payload, headers);
    expect(res).toEqual({ status: 'accepted', jobId: 'job-abc' });
    expect(service.handleMailgun).toHaveBeenCalledWith(payload, expect.any(Object));
  });
});
