(() => {
  const params = new URLSearchParams(location.search);
  history.replaceState(null,"",location.pathname);
  const note = document.getElementById("status");
  note.textContent="Tutup jendela ini dan coba lagi dari portal E-JAFUNG.";
  const key = sessionStorage.getItem("ej-google");
  sessionStorage.removeItem("ej-google");
  if (!/^[a-f0-9-]{36}$/.test(key) || !window.BroadcastChannel) return;
  const channel = new BroadcastChannel("ej-google-"+key);
  channel.onmessage=event=>{
    if (event.data!=="received") return;
    channel.close();
    note.textContent="Kembali ke portal E-JAFUNG. Jendela ini bisa ditutup.";
    window.close();
  };
  channel.postMessage({code:params.has("error") ? null : params.get("code")});
})();
