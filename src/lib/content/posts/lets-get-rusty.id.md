---
title: "Let's Get Rusty 🦀"
excerpt: "Perjalanan pribadi dari ngoprek APK dan Eclipse sampai jatuh cinta sama Rust — dan kenapa Java akan selalu jadi bahasa yang membentuk cara pikirku soal kode."
---

> **Disclaimer:** Semua yang ada di tulisan ini murni pemikiran dan opini pribadi. Kamu boleh setuju, boleh juga nggak — dan itu sama sekali nggak masalah. Mari *agree to disagree*, dan tetap saling menghargai ya. 🦀

---

## Awal mula semuanya

Pertemuan pertamaku yang sebenarnya dengan dunia pemrograman bukan lewat kursus atau buku teks. Semuanya dimulai dari ngoprek APK dan *flashing* custom ROM di Android.

Waktu itu aku lumayan dalam di dunia itu — *patching* aplikasi, ngubah file sistem, dan ngulik apa saja yang ada di balik layar. Sampai di satu titik, ada satu pikiran yang tiba-tiba lewat di kepala: *Selama ini aku cuma memodifikasi buatan orang lain. Gimana kalau aku beneran bikin sesuatu sendiri?*

Pertanyaan sederhana itu mengubah segalanya.

## Eclipse, NetBeans, dan bahasa bernama Java

Aku mulai cari tahu gimana cara bikin aplikasi Android. Tool pertama yang kutemui waktu itu adalah Eclipse, NetBeans, dan Android Studio — dan bahasa pemrograman yang selalu hadir di semuanya adalah **Java**.

Aku berangkat dari nol besar. Nggak ada latar belakang ilmu komputer, nggak pernah ikut kelas *coding*, nggak ada pengalaman sebelumnya. Cuma modal rasa penasaran dan waktu luang yang lumayan banyak. Aku mulai belajar Java dari dasar banget.

## Dunia kuliah terasa beda

Lalu aku masuk kuliah, dan di semester pertama langsung ketemu mata kuliah algoritma dan struktur data. Bahasa yang dipakai? **C**.

C adalah bahasa tersulit yang pernah kupelajari — nomor dua setelah Assembly. Nggak ada yang jagain atau bantuin di belakang layar. Kamu atur memori sendiri, mikir pakai *pointer*, salah sedikit langsung *crash*. Memang brutal, tapi justru dari situ aku paham gimana mesin sebenarnya bekerja di balik semua abstraksi.

Setelah C, aku sempat lewat PHP, JavaScript, dan beberapa bahasa lain di sepanjang jalan. Tapi sebanyak apa pun bahasa yang kucoba, **Java selalu terasa seperti rumah**.

## Kenapa Java terasa seperti rumah

Sampai sekarang pun aku nggak sepenuhnya paham kenapa. Tapi kurasa intinya di sini: Java adalah bahasa OOP dengan aturan yang masuk akal begitu kamu memahaminya.

*Type safety*. Objek. *Method*. Struktur yang rapi. *Separation of concerns*. *Blueprint* — dalam bentuk *interface* dan *abstract class* — yang memaksamu untuk *berpikir* soal desain dulu sebelum menulis satu baris logika pun.

```java
interface UserRepository {
    User findById(long id);
    void save(User user);
}
class SqlUserRepository implements UserRepository {
    private final Database db;
    SqlUserRepository(Database db) { this.db = db; }
    @Override
    public User findById(long id) {
        return db.query("SELECT * FROM users WHERE id = ?", id, User.class);
    }
    @Override
    public void save(User user) { db.execute("INSERT INTO users ...", user); }
}
class UserService {
    private final UserRepository repo;
    UserService(UserRepository repo) { this.repo = repo; }
    public User getUser(long id) { return repo.findById(id); }
}
```

Buat seseorang yang mulai dari nol, ini rasanya seperti pencerahan. Definisikan kontraknya dulu. Implementasikan secara terpisah. *Compiler* bakal menegakkan setiap aturan — salah tipe data, lupa implementasi *method*, kodenya nggak akan mau di-*compile*.

Dan tentu saja, ada **Garbage Collector (GC)**. Di Java, manajemen memori sepenuhnya otomatis. Kamu bikin objek pakai `new`, pakai, lalu lupakan. Di balik layar, JVM menjalankan *background thread* yang secara berkala mengecek *heap*, melacak referensi yang masih aktif, dan otomatis membersihkan objek yang sudah nggak terjangkau lagi. Buat pemula, ini berasa seperti sulap. Aku nggak perlu pusing soal *memory leak*, *dangling pointer*, atau manggil `free()` secara manual seperti waktu pakai C. GC jadi jaring pengamanku, bikin aku bisa fokus sepenuhnya membangun fitur.

Java adalah bahasa yang membentuk seluruh *mental model*-ku tentang seperti apa seharusnya pemrograman itu. Kode harus terstruktur. Setiap bagian harus punya tanggung jawab yang jelas. Arsitektur itu penting. Sejak momen aku paham itu, cara pandang itu nggak pernah hilang lagi.

Dan sejak saat itu, aku terus menulis Java dalam berbagai bentuk.

## Tapi nggak ada sistem yang sempurna

Java itu hebat. Tapi Java juga berat.

Kasih Java RAM 8GB, dan dia pasti nemu cara buat menghabiskan semuanya. Waktu *startup* JVM, *overhead* memori, dan betapa panjangnya beberapa *pattern* — semuanya adalah biaya nyata. Kamu menukar performa dan efisiensi sumber daya demi produktivitas developer dan kematangan ekosistem. Di banyak konteks, kompromi itu sangat masuk akal, tapi tetap saja itu sebuah kompromi.

*Garbage Collector*, walaupun sangat nyaman, bukan sesuatu yang gratis. Dia butuh ekstra memori untuk melacak referensi, dan memunculkan jeda *"Stop-the-World"* di mana seluruh aplikasi berhenti sejenak untuk membersihkan *heap*. Akibatnya, bahkan backend Java yang sederhana pun butuh *container* yang lumayan besar supaya bisa berjalan nyaman tanpa kehabisan memori.

<img src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTuuFof6n24fdtlHURawv4KSmu__Ju5x1Me_L_aNvdPz_UpJO9dOj1OkCxY&s=10" alt="Java memakan habis seluruh RAM" style="max-width: 300px; width: 100%; display: block; margin: 1.5rem auto; border-radius: 8px;" />

Selama bertahun-tahun, aku menerima kompromi-kompromi itu begitu saja tanpa banyak berpikir.

## Perkenalan dengan Rust — dan gimana aku sampai di sini

### 2018: Node.js dan rasa penasaran

Di tahun 2018 aku mencoba Node.js untuk pertama kalinya. Dan seperti biasa, rasa penasaranku nggak membiarkan aku sekadar memakainya — aku harus tahu gimana cara kerjanya di dalam.

Jadi aku mulai menggali. Ternyata Node.js dibangun di atas V8, mesin JavaScript milik Google, dan di lapisan *binding*-nya ada yang bersinggungan dengan Rust. Itu pertama kalinya aku benar-benar membaca kata "Rust" dalam konteks teknis yang terasa relevan buatku.

Tapi waktu itu aku nggak lanjut mendalami. Cuma kucatat, kusimpan di sudut kepala, lalu lanjut jalan lagi.

### Masa-masa frontend

Beberapa waktu setelah itu aku cukup dalam di ekosistem frontend — membangun berbagai hal di web, mengeksplorasi *tooling*, dan makin nyaman dengan dunia JavaScript. Seru banget, selalu ada hal baru untuk dicoba.

Lalu sesuatu yang menarik mulai terjadi. Tool-tool yang sudah sehari-hari kupakai mulai menyebut Rust secara diam-diam di *release notes* dan blog mereka. Vite, yang sudah lama kupakai, mulai mengadopsi *tooling* berbasis Rust di *build pipeline*-nya. Ekosistem di bawah kakiku mulai berubah pelan-pelan tanpa pengumuman heboh.

Sampai di satu titik, sebuah berita tentang Rust — aku bahkan lupa persisnya berita apa — berhasil menembus kebisingan dan langsung nyantol. Ada sesuatu yang *klik*. Aku memutuskan: ini waktunya buat beneran nyoba.

### Kontak pertama

Pertama kali aku menulis kode Rust, aku langsung tahu ini bakal berbeda dari semua bahasa yang pernah kucoba sebelumnya.

Rust memperkenalkanku pada konsep-konsep yang belum pernah kutemui sepanjang tahun-tahun belajarku. **Borrow checker**. **Ownership**. Gagasan bahwa keamanan memori bisa dijamin saat *compile time*, bukan saat *runtime* — bukan lewat *garbage collection*, bukan pula mengandalkan disiplin manusia semata, melainkan lewat bahasanya sendiri yang menolak meng-*compile* kode yang berpotensi bermasalah.

```rust
fn main() {
    let name = String::from("Trian");
    let greeting = say_hello(name); // ownership berpindah (move) ke dalam fungsi
    println!("{}", greeting);
    // println!("{}", name); // compile error: value sudah di-move, nggak bisa dipakai lagi di sini
}
fn say_hello(s: String) -> String {
    format!("Hello, {}!", s)
}
```

Susah banget awalnya. *Compiler*-nya ketat dengan cara yang terasa hampir konfrontatif di hari-hari pertama. Kamu nulis sesuatu yang kelihatan sangat masuk akal, eh *compiler*-nya nolak sambil menjelaskan persis kenapa logikamu nggak aman. Nggak kasar sih — malah sangat membantu — tapi tegas banget.

Tapi aku terus jalan. Dan makin sering dicoba, makin kerasa masuk akal konsep-konsepnya.

**Ownership** adalah mekanisme inti manajemen memori di Rust. Di C/C++ kamu atur memori manual, dan itu rawan salah. Di Java, *garbage collector* yang bersih-bersih saat *runtime*. Rust mengambil jalan ketiga: *Ownership*. Setiap nilai di Rust punya satu variabel yang disebut *owner*. Dalam satu waktu hanya boleh ada satu *owner*, dan begitu *owner*-nya keluar dari *scope*, nilai itu otomatis dihapus (*dropped*). Kalau kamu melempar nilai ke fungsi lain, *ownership*-nya "berpindah" (*move*) ke fungsi tersebut, dan variabel asalnya jadi nggak valid lagi. Jaminan teknis ini memastikan keamanan memori dengan **nol** *overhead* saat *runtime*.

**Lifetimes** adalah cara *compiler* memeriksa referensi (*borrow*). Karena Rust mengizinkan kita meminjam data tanpa mengambil alih *ownership*, ada risiko munculnya *"dangling reference"* — referensi ke data yang sebenarnya sudah dihapus dari memori. Untuk mencegahnya, Rust memakai *lifetimes* (sering ditulis dengan sintaks seperti `'a`). *Lifetime* adalah parameter analisis statis yang membuktikan ke *borrow checker* bahwa sebuah referensi dijamin valid selama data aslinya masih hidup. Intinya *compiler* sedang memastikan: *kamu nggak boleh pakai referensi ini karena pemilik datanya sudah lebih dulu dihapus.*

**Traits** adalah pendekatan Rust untuk polimorfisme dan berbagi perilaku, mirip *interface* di Java tapi jauh lebih fleksibel. Alih-alih mewarisi perilaku dari *parent class*, kamu mendefinisikan *trait* untuk menggambarkan kapabilitas (misalnya `Display` untuk sesuatu yang bisa dicetak, atau `Serialize` untuk sesuatu yang bisa diubah jadi JSON). Kamu bisa mengimplementasikan *trait* untuk tipe data apa pun — termasuk tipe dari *standard library* yang bukan buatanmu — sehingga arsitektur kode jadi jauh lebih *composable*, *decoupled*, dan bersih tanpa beban pohon *inheritance* yang dalam.

**Macros** adalah alat *metaprogramming* yang sekilas terlihat seperti fungsi (ditandai dengan `!`, seperti `println!`), tapi cara kerjanya beda. Alih-alih dijalankan saat *runtime*, *macro* diekspansi menjadi kode saat *compile time*. *Macro* di Rust bersifat *"hygienic"*, artinya nggak bakal nggak sengaja bentrok sama variabel di *scope* tempat dia dipanggil. Ini bikin kita bisa menghilangkan *boilerplate*, melakukan pengecekan saat *compile time*, sampai bikin sintaks khusus di dalam Rust sendiri.

Secara pribadi, di luar semua fitur teknis itu, **aku beneran jatuh cinta sama cara sintaks Rust ditulis**. Datang dari Java yang cukup panjang dan JavaScript/TypeScript yang serba bebas, sintaks Rust terasa sangat rapi, ekspresif, dan penuh kesengajaan. *Pattern matching* lewat `match` rasanya nikmat banget dipakai, blok berbasis ekspresi bikin alur kode mengalir alami tanpa `return` berulang-ulang, dan *combinator* bergaya fungsional (`.map()`, `.and_then()`, `.filter()`) bikin transformasi data jadi enak dibaca.

## Jalan di atas Rust: Proyek Pribadi dan Infra Ringan

Selama beberapa tahun terakhir, aku mulai beralih ke Rust untuk proyek-proyek pribadi dan kerjaan *freelance*. Sebagian besar kupakai buat bikin layanan backend, dan alasannya sederhana: penggunaan memori dan efisiensi *deployment*.

Di ekosistem JVM, satu aplikasi Spring Boot sederhana saja bisa gampang *idle* di 200MB–400MB RAM. Kalau kamu mau nge-*host* lima *microservice* berbeda untuk proyek sampingan, kamu butuh server yang lumayan besar cuma buat bikin semuanya tetap nyala. Dengan Rust, *binary* hasil kompilasinya sangat kecil dan biasanya cuma *idle* di 10MB–20MB RAM. *Throughput*-nya tinggi dengan beban CPU yang nyaris nggak berasa, dan pengecekan saat *compile time* bikin aplikasinya jarang banget *crash* di produksi.

Karena efisiensi ini, aku bisa menjalankan beberapa backend Rust sekaligus di infrastruktur *cloud* kecil yang hemat biaya tanpa bikin server ngos-ngosan.

Faktanya, **website ini sendiri** (`portfolio-web`), bareng aplikasi-aplikasiku yang lain di bawah domain `trian.space`, semuanya berjalan di atas **[Shipyard](/projects/shipyard)**.

Shipyard adalah proyek *open-source* pribadiku — sebuah Platform-as-a-Service (PaaS) *self-hosted* yang bekerja mirip Vercel atau Heroku versi pribadi. Aku membangunnya sepenuhnya dengan Rust. Dia berkomunikasi dengan Docker lewat WebSockets, mengatur *deployment container* secara otomatis, mengurus sertifikat SSL, mengorkestrasi Docker Swarm, dan melakukan *streaming log deployment* secara *real-time*. Membangun Shipyard di atas Rust memungkinkanku merancang sistem orkestrasi konkuren yang sangat stabil sambil nyaris nggak memakan sumber daya server.

## Penutup: Pergeseran Cara Berpikir

Pada akhirnya, aku suka pakai Rust bukan karena ikut-ikutan *hype*, dan bukan karena bahasanya lagi populer dibicarakan orang di internet.

Aku pakai Rust karena ia benar-benar mengubah cara kita berpikir saat menulis kode.

Konsep-konsep yang dibawa Rust bukanlah aturan ribet yang sengaja dibuat untuk mempersulit hidup. Malah, kalaupun Rust nggak pernah diciptakan, *mental model*-nya adalah cara berpikir yang *seharusnya* memang kita pakai sebagai programmer. Kita seharusnya selalu bertanya:
- Siapa yang memiliki (*owns*) data ini?
- Kapan memori ini dialokasikan?
- Berapa lama referensi ini perlu ada?
- Kapan sumber daya ini aman untuk dibersihkan?

Java menyembunyikan pertanyaan-pertanyaan ini di balik *Garbage Collector*, sementara C membuatnya berbahaya kalau lengah. Rust membawanya ke permukaan, memaksamu menjawabnya sejak *compile time*, dan membalasnya dengan *software* yang super cepat sekaligus kokoh.

---

Terima kasih banyak sudah meluangkan waktu membaca celotehanku! Kalau kamu ingin berdiskusi soal tulisan ini, berbagi perjalanan belajarmu sendiri, atau ngobrol soal Rust dan Java, silakan mampir dan hubungi aku. Semua detail kontak dan formulirnya ada di halaman [kontak](/contact). Aku bakal senang banget dengar perspektifmu!
