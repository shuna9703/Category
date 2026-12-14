// buffers the frame loop fills from the analyser: the spectrum (u8) and the waveform (td);
// SLEN holds arc lengths along the drawn trail of the figure
const u8 = new Uint8Array(512), td = new Float32Array(1024), SLEN = new Float32Array(96);
