import { render, screen } from '@testing-library/react';
import { LeadCta } from '@/components/leads/lead-cta';

describe('LeadCta', () => {
  it('cờ tắt: chỉ là nhãn tĩnh "Sắp ra mắt", không phải link/button và không focus được', () => {
    const { container } = render(<LeadCta label="Đăng ký lái thử" enabled={false} />);
    expect(screen.getByText(/Sắp ra mắt/)).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(container.querySelector('[tabindex]')).toBeNull();
    expect(container.querySelector('a, button')).toBeNull();
  });

  it('cờ bật: là nút mở form (không còn "Sắp ra mắt")', () => {
    render(<LeadCta label="Nhận tư vấn" enabled />);
    expect(screen.getByRole('button', { name: 'Nhận tư vấn' })).toBeInTheDocument();
    expect(screen.queryByText(/Sắp ra mắt/)).not.toBeInTheDocument();
  });
});