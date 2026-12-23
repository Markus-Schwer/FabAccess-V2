import { BadRequestException } from '@nestjs/common';
import { MjmlService } from './mjml.service';

describe('MjmlService', () => {
  let service: MjmlService;

  beforeEach(() => {
    service = new MjmlService();
  });

  const validMjml = `<mjml>
  <mj-body>
    <mj-section>
      <mj-column>
        <mj-text>Hello FabAccess</mj-text>
      </mj-column>
    </mj-section>
  </mj-body>
</mjml>`;

  // structurally wrong but still parseable: produces MJML validation errors
  const invalidMjml = '<mjml><mj-body><mj-text>unclosed column</mj-text></mj-body></mjml>';

  describe('convertToHtml', () => {
    it('converts valid MJML to HTML without errors', async () => {
      const result = await service.convertToHtml(validMjml);

      expect(result.hasErrors).toBe(false);
      expect(result.error).toBeUndefined();
      expect(result.html).toContain('Hello FabAccess');
      expect(result.html).toContain('<!doctype html>');
    });

    it('reports MJML validation errors instead of throwing', async () => {
      const result = await service.convertToHtml(invalidMjml);

      expect(result.hasErrors).toBe(true);
      expect(result.error).toBeTruthy();
    });

    it('throws BadRequestException when MJML parsing throws', async () => {
      await expect(service.convertToHtml(null as unknown as string)).rejects.toThrow(BadRequestException);
      await expect(service.convertToHtml('this is not mjml at all')).rejects.toThrow(BadRequestException);
    });
  });

  describe('validateAndConvert', () => {
    it('returns the rendered HTML for valid MJML', async () => {
      const html = await service.validateAndConvert(validMjml);

      expect(html).toContain('Hello FabAccess');
    });

    it('throws BadRequestException when the MJML has validation errors', async () => {
      await expect(service.validateAndConvert(invalidMjml)).rejects.toThrow(BadRequestException);
      await expect(service.validateAndConvert('this is not mjml at all')).rejects.toThrow(BadRequestException);
    });
  });
});
