/* Menu Admin: ubah informasi halaman awal */
(async function () {
  "use strict";
  const S = window.SkorStorage;
  const B = window.SkorBeranda;
  await S.ensureSeeded();
  if (!S.requireRole("analis", "../../index.html")) return;

  const form = document.getElementById("berandaForm");
  const alertBox = document.getElementById("berandaAlert");
  let data = B.ambil();
  let berubah = false;
  let aktif = 0;

  const pesan = (teks, ok) => {
    alertBox.textContent = teks;
    alertBox.className = "alert alert-" + (ok ? "success" : "error");
  };
  const ambilNilai = (path) => path.split(".").reduce((o, k) => o[k], data);
  const isiNilai = (path, nilai) => {
    const keys = path.split(".");
    const last = keys.pop();
    keys.reduce((o, k) => o[k], data)[last] = nilai;
  };
  const el = (tag, attrs, anak) => {
    const node = Object.assign(document.createElement(tag), attrs || {});
    (anak || []).forEach((c) => node.appendChild(c));
    return node;
  };

  const teks = (label, path, panjang) => {
    const id = "f-" + path.replace(/\./g, "-");
    const input = el(panjang ? "textarea" : "input", { id: id, maxLength: panjang ? 500 : 120 });
    if (panjang) input.className = "review-input";
    else input.type = "text";
    input.value = ambilNilai(path);
    input.addEventListener("input", () => { isiNilai(path, input.value); berubah = true; });
    return el("div", { className: "form-group" }, [el("label", { htmlFor: id, textContent: label }), input]);
  };

  const centang = (label, path) => {
    const input = el("input", { type: "checkbox", checked: ambilNilai(path) });
    input.addEventListener("change", () => { isiNilai(path, input.checked); berubah = true; });
    return el("div", { className: "form-group" }, [el("label", {}, [input, document.createTextNode(" " + label)])]);
  };

  const gambar = (label, path) => {
    const wrap = el("div", { className: "form-group" });
    const gambarUlang = () => {
      const nilai = ambilNilai(path);
      const input = el("input", { type: "file", accept: "image/*" });
      input.addEventListener("change", async () => {
        const hasil = await S.readProof(input.files[0]);
        if (!hasil) return pesan("File gambar tidak bisa dibaca.", false);
        isiNilai(path, hasil);
        berubah = true;
        gambarUlang();
      });
      wrap.replaceChildren(el("label", { textContent: label }));
      if (nilai) {
        const src = nilai.startsWith("data:") ? nilai : "../../" + nilai;
        const hapus = el("button", { type: "button", className: "btn btn-danger-outline", textContent: "Hapus gambar" });
        hapus.addEventListener("click", () => { isiNilai(path, ""); berubah = true; gambarUlang(); });
        wrap.append(el("img", { className: "beranda-preview", src: src, alt: "" }), input, hapus);
      } else {
        wrap.append(input);
      }
    };
    gambarUlang();
    return wrap;
  };

  /* Satu butir yang bisa dibuka-tutup; judulnya mengikuti isi agar mudah dicari */
  const kelompok = (nama, isi, path, terbuka) => {
    const cuplikan = el("span");
    const segarkan = () => { cuplikan.textContent = path ? ambilNilai(path) : ""; };
    segarkan();
    const node = el("details", { className: "beranda-item", open: !!terbuka }, [
      el("summary", {}, [el("strong", { textContent: nama }), cuplikan]),
      el("div", { className: "beranda-item-isi" }, isi),
    ]);
    node.addEventListener("input", segarkan);
    return node;
  };
  const pasangan = (nama, path) => ambilNilai(path).map((_, i) =>
    kelompok(nama + " " + (i + 1), [
      teks("Judul", path + "." + i + ".judul"),
      teks("Isi", path + "." + i + ".teks", true),
    ], path + "." + i + ".judul", i === 0)
  );
  const judulBagian = (id) => [teks("Judul bagian", id + ".judul"), teks("Keterangan di bawah judul", id + ".sub", true)];
  const catatan = (t) => el("p", { className: "beranda-catatan", textContent: t });

  const susun = () => {
    const bagian = [
      ["hero", "Bagian utama", "Yang pertama dilihat pengunjung, paling atas halaman.", [
        teks("Judul besar", "hero.judul", true),
        teks("Deskripsi", "hero.deskripsi", true),
        teks("Tulisan tombol daftar", "hero.tombol"),
        gambar("Gambar (jika kosong, memakai ilustrasi bawaan)", "hero.gambar"),
        teks("Keterangan gambar", "hero.keterangan", true),
        ...pasangan("Poin", "hero.poin"),
      ]],
      ["alur", "Alur layanan", "Tiga langkah cara memakai layanan.", [...judulBagian("alur"), ...pasangan("Langkah", "alur.langkah")]],
      ["dinilai", "Yang dinilai", "Lima hal penilaian. Poinnya (35, 20, 15, 15, 15) mengikuti rumus skor dan tidak bisa diubah.", [
        ...judulBagian("dinilai"), ...pasangan("Penilaian", "dinilai.item"),
      ]],
      ["ulasan", "Ulasan UMKM", "Ulasan asli yang disetujui di menu Ulasan & Keluhan tampil lebih dulu. Contoh di bawah hanya mengisi sisa tempat, sampai total 3.", [
        ...judulBagian("ulasan"),
        centang("Tampilkan contoh ulasan", "ulasan.contohTampil"),
        ...data.ulasan.contoh.map((_, i) => kelompok("Contoh " + (i + 1), [
          teks("Komentar", "ulasan.contoh." + i + ".komentar", true),
          teks("Bidang usaha", "ulasan.contoh." + i + ".bidang"),
          teks("Inisial", "ulasan.contoh." + i + ".initials"),
          gambar("Foto", "ulasan.contoh." + i + ".foto"),
          teks("Keterangan foto (untuk pembaca layar)", "ulasan.contoh." + i + ".alt"),
        ], "ulasan.contoh." + i + ".bidang", i === 0)),
      ]],
      ["footer", "Bagian bawah", "Informasi dan media sosial di akhir halaman.", [
        ...pasangan("Kolom", "footer.kolom"),
        kelompok("Media sosial", [
          teks("Judul", "footer.sosialJudul"),
          teks("Keterangan", "footer.sosialCatatan"),
          ...["Facebook", "Instagram", "Email", "YouTube"].map((n, i) => teks(n, "footer.sosial." + i)),
        ]),
        teks("Teks penutup", "footer.penutup", true),
      ]],
    ];

    const nav = el("nav", { className: "beranda-tabs" });
    nav.setAttribute("aria-label", "Pilih bagian beranda");
    const panel = [];
    const pilih = (n) => {
      aktif = n;
      panel.forEach((p, i) => p.classList.toggle("hidden", i !== n));
      [...nav.children].forEach((t, i) => t.setAttribute("aria-pressed", String(i === n)));
    };
    bagian.forEach(([id, nama, info, isi], n) => {
      const tab = el("button", { type: "button" });
      const tandai = () => { tab.textContent = nama + (id !== "footer" && !data[id].tampil ? " (disembunyikan)" : ""); };
      tandai();
      tab.addEventListener("click", () => pilih(n));
      nav.append(tab);
      const sakelar = id === "footer" ? [] : [centang("Tampilkan bagian ini di beranda", id + ".tampil")];
      const p = el("section", { className: "card beranda-panel" }, [el("h2", { textContent: nama }), catatan(info), ...sakelar, ...isi]);
      p.addEventListener("change", tandai);
      panel.push(p);
    });
    form.replaceChildren(nav, ...panel);
    pilih(aktif);
  };

  const belum = () => { if (berubah) pesan("Ada perubahan yang belum disimpan.", false); };
  ["input", "change", "click"].forEach((ev) => form.addEventListener(ev, belum));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (B.simpan(data)) {
      berubah = false;
      pesan("Tersimpan. Halaman awal sudah diperbarui.", true);
    } else {
      pesan("Gagal menyimpan: penyimpanan peramban penuh. Kurangi atau hapus beberapa gambar.", false);
    }
  });

  document.getElementById("btnResetBeranda").addEventListener("click", () => {
    if (!window.confirm("Kembalikan semua isi halaman awal ke bawaan?")) return;
    B.reset();
    data = B.ambil();
    berubah = false;
    susun();
    pesan("Halaman awal dikembalikan ke isi bawaan.", true);
  });

  window.addEventListener("beforeunload", (e) => {
    if (berubah) e.preventDefault();
  });

  susun();
})();
