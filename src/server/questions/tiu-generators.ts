// Dipindahkan dari gen.js prototipe "Simulasi SKD CPNS".
/* eslint-disable */
// @ts-nocheck
// Generator soal TIU. Tiap fungsi mengembalikan {q, o, c, e, svg?}
const R=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const P=a=>a[R(0,a.length-1)];
const SH=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=R(0,i);[a[i],a[j]]=[a[j],a[i]]}return a};
function mc(q,right,wrong,e){const o=SH([right,...wrong.slice(0,4)]);return{q,o,c:o.indexOf(right),e}}
function num(q,ans,e,step=1,suf=""){const s=new Set();while(s.size<4){const v=Math.round((ans+P([-4,-3,-2,-1,1,2,3,4])*step)*100)/100;if(v>0&&v!==ans)s.add(v);else if(ans<=4*step)s.add(ans+R(1,9)*step)}const f=v=>v.toLocaleString("id-ID")+suf;return mc(q,f(ans),[...s].map(f),e)}
const NAMA=["Andi","Bima","Citra","Dewi","Eka","Fajar","Gita","Hadi","Intan","Joko","Kirana","Lukman"];
const KEL=[["pegawai disiplin","datang tepat waktu","peserta pelatihan"],["dokter","menguasai anatomi","relawan posko"],["arsiparis","teliti","anggota tim audit"],["analis data","mampu membaca grafik","peserta rapat"],["petugas loket","ramah","pegawai baru"],["pranata komputer","memahami jaringan","panitia seleksi"],["guru penggerak","mengikuti lokakarya","warga komplek"],["auditor","bersertifikat","anggota koperasi"]];
const G={
silogisme(){const[A,B,C]=P(KEL),t=R(0,2);
 if(t===0)return mc(`Semua ${A} ${B}. Sebagian ${C} tidak ${B}. Kesimpulan yang pasti benar adalah ...`,`Sebagian ${C} bukan ${A}`,[`Semua ${C} bukan ${A}`,`Sebagian ${A} bukan ${C}`,`Semua yang ${B} adalah ${A}`,`Sebagian ${C} adalah ${A}`],`Kontraposisi: yang tidak ${B} pasti bukan ${A}.`);
 if(t===1){const n=P(NAMA);return mc(`Semua ${A} ${B}. ${n} tidak ${B}. Maka ...`,`${n} bukan ${A}`,[`${n} adalah ${A}`,`${n} mungkin ${A}`,`Sebagian ${A} tidak ${B}`,`Semua yang bukan ${A} tidak ${B}`],"Modus tollens: jika p maka q; bukan q, maka bukan p.")}
 return mc(`Semua ${A} ${B}. Sebagian ${C} adalah ${A}. Kesimpulan yang pasti benar adalah ...`,`Sebagian ${C} ${B}`,[`Semua ${C} ${B}`,`Semua yang ${B} adalah ${C}`,`Sebagian ${C} tidak ${B}`,`Semua ${A} adalah ${C}`],`Bagian dari ${C} yang merupakan ${A} pasti ${B}.`)},
induktif(){const t=R(0,2);
 if(t===0){const[x,y]=P([["pendaftaran daring","waktu antre"],["presensi digital","angka keterlambatan"],["sistem antrean otomatis","keluhan pemohon"],["pengingat jadwal","jumlah pasien mangkir"]]),a=R(28,36),b=R(37,45),c=R(30,42);return mc(`Setelah ${x} diterapkan, ${y} di kantor P turun ${a}%, di Q turun ${b}%, dan di R turun ${c}%. Kantor S berkarakteristik serupa dan akan menerapkannya. Perkiraan paling kuat adalah ...`,`${y} di kantor S cenderung turun`,[`${y} di kantor S pasti turun ${Math.round((a+b+c)/3)}%`,`${y} di semua kantor akan hilang`,`${y} di kantor S tidak berubah`,`${y} di kantor S cenderung naik`],"Kesimpulan induktif bersifat peluang, bukan kepastian.")}
 if(t===1){const base=R(12,30)*10,d=R(2,6)*10;return num(`Jumlah pemohon layanan empat bulan berturut-turut: ${base}, ${base+d}, ${base+2*d}, ${base+3*d}. Jika pola berlanjut, perkiraan bulan keenam adalah ...`,base+5*d,`Naik tetap ${d} per bulan.`,d)}
 const x=P(["hujan lebat","pemadaman listrik","akhir bulan","pembaruan aplikasi"]),y=P(["antrean memanjang","layanan melambat","aduan meningkat"]);return mc(`Dalam 9 dari 10 kejadian ${x}, ${y}. Hari ini terjadi ${x}. Pernyataan paling tepat adalah ...`,`Besar kemungkinan ${y}`,[`Pasti ${y}`,`Tidak mungkin ${y}`,`${x} satu-satunya penyebab ${y}`,`Jika ${y}, pasti terjadi ${x}`],"Frekuensi tinggi menunjukkan peluang besar, bukan kepastian atau sebab tunggal.")},
analitis(){const n=SH(NAMA).slice(0,5);
 if(R(0,1)){const k=R(0,4);return mc(`Lima orang presentasi bergiliran. ${n[2]} urutan ketiga. ${n[3]} tepat setelah ${n[2]}. ${n[1]} bukan yang pertama atau terakhir. ${n[0]} tampil sebelum ${n[4]}. Siapa urutan ke-${k+1}?`,n[k],n.filter((_,i)=>i!==k),`Urutan: ${n.join(", ")}.`)}
 const k=R(0,4);return mc(`Lima orang diurutkan dari yang paling senior. ${n[1]} tepat di bawah ${n[0]}. ${n[2]} tepat di bawah ${n[1]}. ${n[4]} paling junior. ${n[0]} paling senior. ${n[3]} berada di antara ${n[2]} dan ${n[4]}. Siapa di peringkat ${k+1}?`,n[k],n.filter((_,i)=>i!==k),`Urutan: ${n.join(" > ")}.`)},
hitung(){const t=R(0,2);
 if(t===0){const a=R(3,16)*40,b=R(2,12)*8,c=R(2,9)*30;return num(`25% × ${a} + 0,125 × ${b*1} − ⅔ × ${c} + ${c} = ...`,a/4+b/8+c/3,"Ubah ke pecahan: 1/4, 1/8, 2/3.",5)}
 if(t===1){const a=R(12,48),b=R(11,19),c=R(5,Math.min(25,Math.floor(Math.sqrt(a*20-1))));return num(`${a} × ${b} + ${a} × ${20-b} − ${c}² = ...`,a*20-c*c,`Faktorkan ${a} × 20, lalu kurangi ${c*c}.`,10)}
 const x=R(11,35),y=R(2,9);return num(`√${x*x} × ${y} + ${y}³ = ...`,x*y+y**3,`${x} × ${y} + ${y**3}.`,y)},
deret(){const t=R(0,3),a=R(2,12),d=R(2,7);let s=[],e;
 if(t===0){let v=a;for(let i=0;i<7;i++){s.push(v);v+=d+i*2}e="Selisih bertambah 2 setiap langkah."}
 else if(t===1){for(let i=0;i<4;i++)s.push(a+i*d,40-i*d+a);e="Dua deret berselang-seling."}
 else if(t===2){let v=a;for(let i=0;i<7;i++){s.push(v);v=i%2?v+d:v*2}e=`Pola ×2 lalu +${d}.`}
 else{s=[a,a+d];while(s.length<7)s.push(s.at(-1)+s.at(-2));e="Tiap suku jumlah dua suku sebelumnya."}
 const ans=s.pop();return num(`${s.join(", ")}, ...`,ans,e,d)},
banding(){const L=["x > y","x < y","x = y","2x = y","Hubungan x dan y tidak dapat ditentukan"];const t=R(0,3);let q,k,e;
 if(t===0){const a=R(1,4),b=a+1,c=b+R(1,3),d=c+1;const sw=R(0,1);const eq=(v,m,n)=>`${v}² − ${m+n}${v} + ${m*n} = 0`;q=sw?`${eq("x",c,d)}\n${eq("y",a,b)}`:`${eq("x",a,b)}\n${eq("y",c,d)}`;k=sw?0:1;e=`Akar: {${a}, ${b}} dan {${c}, ${d}}.`}
 else if(t===1){const p=R(2,8)*100,r=R(1,5)*10;q=`x = ${r}% dari ${p}\ny = ${p}% dari ${r}`;k=2;e="a% dari b sama dengan b% dari a."}
 else if(t===2){const n=R(3,9);q=`x² = ${n*n}\ny = ${n}`;k=4;e=`x bisa ${n} atau −${n}.`}
 else{const a=R(11,19),b=R(2,8);q=`x = ${a}² − ${b}²\ny = (${a} − ${b})²`;k=0;e=`x = ${a*a-b*b}, y = ${(a-b)**2}.`}
 return{q,o:L,c:k,e}},
cerita(){const t=R(0,4);
 if(t===0){const[a,b,tg]=P([[12,18,4],[10,15,3],[20,30,6],[12,24,4],[15,30,5]]),L=a*b,sisa=L-tg*(b+a),h=tg+sisa/a;return num(`A menyelesaikan pekerjaan dalam ${a} hari, B dalam ${b} hari. Keduanya bekerja bersama ${tg} hari, lalu B melanjutkan sendiri. Total hari pekerjaan selesai adalah ...`,h,`Anggap pekerjaan ${L} unit: A ${b}/hari, B ${a}/hari. Sisa ${sisa} unit.`,1," hari")}
 if(t===1){const v1=R(4,7)*10,v2=R(4,7)*10,j=R(2,4);return num(`Dua kendaraan berjarak ${(v1+v2)*j} km, berangkat bersamaan saling mendekat dengan kecepatan ${v1} dan ${v2} km/jam. Mereka bertemu setelah ...`,j,"Waktu = jarak ÷ jumlah kecepatan.",.5," jam")}
 if(t===2){const h=R(8,40)*10000,d=P([10,20,25]),d2=P([10,20]),r=h*(1-d/100)*(1-d2/100);return num(`Harga barang Rp${h.toLocaleString("id-ID")} didiskon ${d}%, lalu didiskon lagi ${d2}%. Harga akhirnya (rupiah) adalah ...`,r,"Diskon diterapkan bertahap, bukan dijumlahkan.",h/20)}
 if(t===3){const n=R(4,9),m=R(60,80),x=m+R(1,2)*(n+1);return num(`Rata-rata ${n} orang adalah ${m}. Setelah satu orang bergabung, rata-ratanya menjadi ${(m*n+x)/(n+1)}. Nilai orang baru itu adalah ...`,x,"Total baru dikurangi total lama.",2)}
 const p=R(2,5),q=p+R(1,3),k=R(4,15);return num(`Perbandingan pegawai pria dan wanita ${p} : ${q}. Jika selisihnya ${(q-p)*k} orang, jumlah seluruh pegawai adalah ...`,(p+q)*k,`1 bagian = ${k} orang.`,p+q)}
};

// ---- figural: setiap gambar satu SVG utuh tanpa teks, agar lolos validasi impor.
const shape=(k,x,y,r,fill)=>{const s=`fill="${fill?"currentColor":"none"}" stroke="currentColor" stroke-width="2"`;
 if(k===0)return`<circle cx="${x}" cy="${y}" r="${r}" ${s}/>`;
 const n=[0,3,4,5,6][k];const pts=[...Array(n)].map((_,i)=>{const a=-Math.PI/2+i*2*Math.PI/n+(n===4?Math.PI/4:0);return`${+(x+r*Math.cos(a)).toFixed(2)},${+(y+r*Math.sin(a)).toFixed(2)}`}).join(" ");return`<polygon points="${pts}" ${s}/>`};
const box=inner=>`<svg viewBox="0 0 60 60">${inner}</svg>`;
const body=svg=>svg.slice(svg.indexOf(">")+1,-6);
const frame=(x,y)=>`<rect x="${x+1}" y="${y+1}" width="58" height="58" fill="none" stroke="currentColor" stroke-width="1"/>`;
const at60=(svg,x,y=0)=>`${frame(x,y)}<g transform="translate(${x} ${y})">${body(svg)}</g>`;
const question=(x,y=0)=>`${frame(x,y)}<g transform="translate(${x} ${y})" fill="none" stroke="currentColor" stroke-width="3"><path d="M23 23a7 7 0 1 1 10 6q-3 2 -3 7"/><circle cx="30" cy="44" r="1"/></g>`;
const wide=(inner,w,h=60)=>`<svg viewBox="0 0 ${w} ${h}">${inner}</svg>`;
const arrow=(rot,dots)=>box(`<g transform="rotate(${rot} 30 26)" stroke="currentColor" stroke-width="3" fill="none"><path d="M30 42V10M20 20L30 9l10 11"/></g>`+[...Array(dots)].map((_,i)=>`<circle cx="${30-(dots-1)*5+i*10}" cy="52" r="3" fill="currentColor"/>`).join(""));
function uniq(right,make){const s=new Set([right]);let g=0;while(s.size<5&&g++<500)s.add(make());return[...s].slice(1)}
G.serial=()=>{const start=R(0,3)*90,step=P([45,90,135]),d0=R(1,2),f=i=>arrow((start+i*step)%360,d0+i%4);const right=f(3);const x=mc("Tentukan gambar berikutnya.",right,uniq(right,()=>arrow(R(0,7)*45,R(1,5))),`Panah berputar ${step}° searah jarum jam, titik bertambah satu.`);x.fig=wide(at60(f(0),0)+at60(f(1),68)+at60(f(2),136)+question(204),264);return x};
G.analogi=()=>{const[a,b,c,d]=SH([0,1,2,3,4]);const nest=(o,i,fi)=>box(shape(o,30,30,26,false)+shape(i,30,30,10,fi));const right=nest(d,c,false);const x=mc("Lengkapi hubungan gambar berikut.",right,[nest(c,d,false),nest(d,c,true),nest(c,d,true),nest(d,a,false)],"Bentuk dalam dan luar bertukar posisi.");
 const colon=px=>`<circle cx="${px}" cy="23" r="2.5" fill="currentColor"/><circle cx="${px}" cy="37" r="2.5" fill="currentColor"/>`;
 const equals=px=>`<path d="M${px-6} 25h12M${px-6} 35h12" stroke="currentColor" stroke-width="3" fill="none"/>`;
 x.fig=wide(at60(nest(a,b,false),0)+colon(70)+at60(nest(b,a,false),80)+equals(150)+at60(nest(c,d,false),160)+colon(230)+question(240),300);return x};
G.matriks=()=>{const sh=SH([0,1,2,3,4]).slice(0,3),fl=R(0,1);const cell=(k,n)=>box([...Array(n)].map((_,i)=>shape(k,30-(n-1)*9+i*18,30,8,fl)).join(""));const base=SH([0,1,2]);const at=(r,c)=>[sh[(base[c]+r)%3],(base[c]+2*r)%3+1];const[k,n]=at(2,2),right=cell(k,n);const x=mc("Lengkapi matriks berikut.",right,uniq(right,()=>cell(P(sh),R(1,3))),"Tiap baris dan kolom memuat tiga bentuk berbeda dan jumlah 1, 2, 3.");
 x.fig=wide([0,1,2].map(r=>[0,1,2].map(c=>r===2&&c===2?question(c*64,r*64):at60(cell(...at(r,c)),c*64,r*64)).join("")).join(""),188,188);return x};

export { G };
