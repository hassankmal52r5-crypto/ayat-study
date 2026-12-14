/* One boot only: index.html references this file twice; the second copy must not append the content files again. */
if (window.__ayatBoot) { } else {
window.__ayatBoot = 1;
/* Semester 2 loader. index.html calls this after the app script.
   Files load in order: subject content first, then the picker overlay. */
(function () {
  var files = [
    "16-sem2-path2-1.js",
    "17-sem2-path2-2.js",
    "sem2-path2-3.js",
    "sem2-path2-4.js",
    "sem2-instr-1.js",
    "sem2-instr-2.js",
    "sem2-tech-1.js",
    "sem2-tech-2.js",
    "sem2-tech-3.js",
    "sem2-tech-4.js",
 "sem2-tech-4b.js",
    "sem2-comm-1.js",
    "sem2-comm-2.js",
    "sem2-comm-3.js",
    "sem2-phys-1.js",
    "sem2-phys-2.js",
    "sem2-phys-3.js",
    "sem2-phys-4.js",
    "sem2-phys-5.js",
    "sem2-phys-7.js",
 "sem2-phys-8.js",
 "sem2-phys-9.js",
 "sem2-phys-10.js",
 "sem2-phys-11.js",
 "sem2-phys-12.js",
 "sem2-phys-13.js",
    "sem2-phys-6.js",
    "sem2-prot-1.js",
    "sem2-prot-2.js",
    "sem2-prot-3.js",
    "sem2-prot-4.js",
    "sem2-prot-5.js",
    "sem2-prot-6.js",
    "sem2-sect-1.js",
    "sem2-sect-2.js",
    "sem2-sect-3.js",
    "sem2-sect-4.js",
    "sem2-sect-5.js",
    "15-sem2-core.js"
  ];
  var v = "20261214bootR", i = 0; window.S1V = v;
  function next() {
    if (i >= files.length) return;
    var s = document.createElement("script");
    s.src = files[i++] + "?v=" + v;
    s.onload = next;
    s.onerror = next;
    document.head.appendChild(s);
  }
  next();
})();

}
