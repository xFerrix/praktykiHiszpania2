import app from './server';

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`[SERWER] Działa na porcie ${PORT}`);
  console.log(`[SERWER] URL: http://localhost:${PORT}`);
});
