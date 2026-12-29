import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { LeadForm } from '@/components/leads/lead-form';
import { ConsultationForm, ShowroomContactForm, TestDriveForm } from '@/components/leads/lead-forms';
import { LeadCta } from '@/components/leads/lead-cta';
const NOW = () => new Date('2026-12-01T03:00:00Z'); // 10:00 GMT+7
const CARS = [{ id: 'car-1', name: 'Toyota Vios' }];
const SHOWROOMS = [
  {
    id: 'sr-1',
    name: 'Showroom Quận 7',
    openingHours: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((day) => ({
      day, closed: false, open: '08:00', close: '17:30',
    })),
  },
];
const ok = (code = 'LD-2612-ABC234') =>
  vi.fn(async () => new Response(JSON.stringify({ referenceCode: code }), { status: 201, headers: { 'content-type': 'application/json' } }));
const type = (label: RegExp | string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const fillBasics = () => {
  type(/Họ tên/, 'Nguyễn An');
  type(/Số điện thoại/, '0912 345 678');
  fireEvent.click(screen.getByRole('checkbox'));
};
const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Gửi yêu cầu' }));
describe('LeadForm', () => {
  it('ô đồng ý mặc định chưa tích; honeypot ẩn khỏi trình đọc màn hình và không tab tới', () => {
    render(<ConsultationForm cars={CARS} now={NOW} fetchImpl={ok()} />);
    expect(screen.getByRole('checkbox')).not.toBeChecked();
    const hp = screen.getByTestId('honeypot');
    expect(hp).toHaveAttribute('aria-hidden', 'true');
    expect(within(hp).getByRole('textbox', { hidden: true })).toHaveAttribute('tabindex', '-1');
    expect(screen.queryByRole('textbox', { name: /website/i })).not.toBeInTheDocument();
  });
  it('lỗi tiếng Việt cạnh trường qua aria-describedby, không gọi BFF, giữ dữ liệu', () => {
    const fetchImpl = ok();
    render(<ConsultationForm now={NOW} fetchImpl={fetchImpl} />);
    type(/Họ tên/, 'A');
    type(/Số điện thoại/, '123');
    submit();
    const name = screen.getByLabelText(/Họ tên/);
    expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(document.getElementById(name.getAttribute('aria-describedby')!)).toHaveTextContent('Họ tên phải dài 2–100 ký tự.');
    expect(screen.getByLabelText(/Số điện thoại/)).toHaveAccessibleDescription(/định dạng Việt Nam/);
    expect(screen.getByRole('checkbox')).toHaveAccessibleDescription(/cần đồng ý/);
    expect(screen.getByRole('alert')).toHaveTextContent('Vui lòng kiểm tra lại 3 trường');
    expect(name).toHaveValue('A');
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  it('nút gửi khóa khi chờ; thành công hiện mã tham chiếu', async () => {
    let resolve!: (r: Response) => void;
    const fetchImpl = vi.fn(() => new Promise<Response>((r) => (resolve = r)));
    render(<ConsultationForm cars={CARS} now={NOW} fetchImpl={fetchImpl as never} />);
    fillBasics();
    submit();
    const button = await screen.findByRole('button', { name: 'Đang gửi…' });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    resolve(new Response(JSON.stringify({ referenceCode: 'LD-2612-ABC234' }), { status: 201 }));
    expect(await screen.findByText('LD-2612-ABC234')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Đã ghi nhận yêu cầu');
  });
  it('lỗi trường từ BFF hiện cạnh trường và giữ dữ liệu; 429/5xx hiện thông báo chung', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ status: 400, errors: { phone: ['Số điện thoại không hợp lệ.'] } }), { status: 400 }))
      .mockResolvedValueOnce(new Response('{}', { status: 429, headers: { 'retry-after': '300' } }))
      .mockResolvedValueOnce(new Response('{}', { status: 502 }));
    render(<ConsultationForm now={NOW} fetchImpl={fetchImpl} />);
    fillBasics();
    submit();
    expect(await screen.findByText('Số điện thoại không hợp lệ.')).toBeInTheDocument();
    expect(screen.getByLabelText(/Số điện thoại/)).toHaveValue('0912 345 678');
    submit();
    expect(await screen.findByText(/quá nhiều yêu cầu.*5 phút/)).toBeInTheDocument();
    submit();
    expect(await screen.findByText(/lỗi kết nối/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Họ tên/)).toHaveValue('Nguyễn An');
    expect(screen.queryByText(/LD-/)).not.toBeInTheDocument();
  });
  it('honeypot có giá trị vẫn gửi (BFF xử lý) với trường website', async () => {
    const fetchImpl = ok();
    const { container } = render(<LeadForm kind="consultation" now={NOW} fetchImpl={fetchImpl} />);
    fillBasics();
    fireEvent.change(container.querySelector('input[name="website"]')!, { target: { value: 'spam' } });
    submit();
    await screen.findByText('LD-2612-ABC234');
    expect(JSON.parse((fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1].body as string).website).toBe('spam');
  });
});
describe('TestDriveForm / ShowroomContactForm', () => {
  it('thời điểm < 24 giờ là lỗi trường; hợp lệ thì gửi ISO có +07:00', async () => {
    const fetchImpl = ok();
    render(<TestDriveForm cars={CARS} showrooms={SHOWROOMS} now={NOW} fetchImpl={fetchImpl} />);
    fillBasics();
    fireEvent.click(screen.getByRole('combobox', { name: /Mẫu xe/ }));
    fireEvent.click(screen.getByRole('option', { name: 'Toyota Vios' }));
    fireEvent.click(screen.getByRole('combobox', { name: /Showroom/ }));
    fireEvent.click(screen.getByRole('option', { name: 'Showroom Quận 7' }));
    expect(screen.getByText(/Giờ mở cửa: T2 08:00–17:30/)).toBeInTheDocument();
    type(/Thời điểm mong muốn/, '2026-12-02T09:00');
    submit();
    expect(screen.getByLabelText(/Thời điểm mong muốn/)).toHaveAccessibleDescription(/ít nhất 24 giờ/);
    expect(fetchImpl).not.toHaveBeenCalled();
    type(/Thời điểm mong muốn/, '2026-12-02T10:30');
    submit();
    await screen.findByText('LD-2612-ABC234');
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/public/leads/test-drive');
    expect(JSON.parse(init.body as string)).toMatchObject({ carModelId: 'car-1', showroomId: 'sr-1', preferredAt: '2026-12-02T10:30:00+07:00' });
  });
  it('liên hệ showroom: nội dung dưới 10 ký tự bị chặn', () => {
    const fetchImpl = ok();
    render(<ShowroomContactForm showrooms={SHOWROOMS} initial={{ showroomId: 'sr-1' }} now={NOW} fetchImpl={fetchImpl} />);
    fillBasics();
    type(/Nội dung/, 'ngắn');
    submit();
    expect(screen.getByLabelText(/Nội dung/)).toHaveAccessibleDescription('Nội dung dài 10–1000 ký tự.');
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
describe('LeadCta bật', () => {
  it('mở hộp thoại đúng loại, đổi được loại', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('null', { status: 503 })));
    render(<LeadCta label="Đăng ký lái thử" kind="test-drive" car={{ id: 'car-1', name: 'Toyota Vios' }} enabled />);
    fireEvent.click(screen.getByRole('button', { name: 'Đăng ký lái thử' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'Đăng ký lái thử' })).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Liên hệ showroom' }));
    await waitFor(() => expect(within(dialog).getByRole('heading', { name: 'Liên hệ showroom' })).toBeInTheDocument());
    vi.unstubAllGlobals();
  });
});
