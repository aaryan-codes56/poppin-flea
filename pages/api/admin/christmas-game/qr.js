// The ONE universal QR code for the campaign. It always encodes the live
// game address (CHRISTMAS_GAME_URL), whatever server this runs on.
//   ?format=png|svg   (&download=1 to save it as a file)
import QRCode from 'qrcode';
import { withAdmin } from '@/lib/server/auth';
import { CHRISTMAS_GAME_URL } from '@/lib/christmasGame';

const QR_OPTIONS = {
  errorCorrectionLevel: 'M',
  margin: 4,
  color: { dark: '#22050c', light: '#ffffff' },
};

async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ message: 'Method not allowed' });
  const format = req.query.format === 'svg' ? 'svg' : 'png';
  const filename = `poppin-christmas-game-qr.${format}`;
  if (req.query.download === '1') res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('X-QR-Content', CHRISTMAS_GAME_URL);

  if (format === 'svg') {
    const svg = await QRCode.toString(CHRISTMAS_GAME_URL, { ...QR_OPTIONS, type: 'svg', width: 1024 });
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    return res.status(200).send(svg);
  }
  const png = await QRCode.toBuffer(CHRISTMAS_GAME_URL, { ...QR_OPTIONS, type: 'png', width: 1200 });
  res.setHeader('Content-Type', 'image/png');
  return res.status(200).send(png);
}

export default withAdmin(handler, { roles: ['admin', 'staff'] });
