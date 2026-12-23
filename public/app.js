const pages=[...document.querySelectorAll('.page')];
const nav=[...document.querySelectorAll('nav button')];
const heading=document.querySelector('#heading');
function showPage(id){
  pages.forEach(page=>page.classList.toggle('show',page.id===id));
  nav.forEach(button=>button.classList.toggle('active',button.dataset.page===id));
  heading.textContent=({overview:'Overview',heroes:'Hero Database',meta:'S43 Meta Center',combos:'Combo Meta',account:'Account Analysis',player:'Player Lookup'})[id]||'Overview';
}
nav.forEach(button=>button.addEventListener('click',()=>showPage(button.dataset.page)));
document.querySelectorAll('[data-go]').forEach(button=>button.addEventListener('click',()=>showPage(button.dataset.go)));
document.querySelector('#analyze').addEventListener('click',()=>{
  const h=Math.max(0,Number(document.querySelector('#heroCount').value)||0);
  const s=Math.max(0,Number(document.querySelector('#skinCount').value)||0);
  const e=Math.max(0,Number(document.querySelector('#emblemCount').value)||0);
  document.querySelector('#accountResult').textContent=`Koleksi tercatat: ${h} hero, ${s} skin, ${e} emblem max. Ini ringkasan input, bukan penilaian harga akun.`;
});
fetch('/api/health').then(response=>{if(!response.ok)throw new Error('offline');return response.json();}).then(data=>{
  document.querySelector('#apiState').textContent='SERVER ONLINE';
  document.querySelector('#apiInfo').textContent=`Backend aktif. API key ${data.apiConfigured?'sudah diatur di server':'belum diatur'}. Data live belum otomatis tampil sebelum endpoint dipetakan.`;
}).catch(()=>{
  document.querySelector('#apiState').textContent='SERVER OFFLINE';
  document.querySelector('#apiInfo').textContent='Jalankan server Node.js untuk mengaktifkan backend.';
});
