export const actionRunner = {
  open(url: string) {
    window.open(url, "_blank", "noopener");
  },
  search(query: string) {
    window.open(
      `https://www.google.com/search?q=${encodeURIComponent(query)}`,
      "_blank",
      "noopener",
    );
  },
  torch(on: boolean) {
    const track = (window as unknown as { __jarvisTorchTrack?: MediaStreamTrack })
      .__jarvisTorchTrack;
    if (track && "applyConstraints" in track) {
      track
        .applyConstraints({ advanced: [{ torch: on } as unknown as MediaTrackConstraints] })
        .catch(() => undefined);
    } else {
      navigator.mediaDevices
        ?.getUserMedia({ video: { facingMode: "environment" } })
        .then((stream) => {
          const t = stream.getVideoTracks()[0];
          (window as unknown as { __jarvisTorchTrack?: MediaStreamTrack }).__jarvisTorchTrack = t;
          return t.applyConstraints({
            advanced: [{ torch: on } as unknown as MediaTrackConstraints],
          });
        })
        .catch(() => undefined);
    }
  },
  battery() {
    type BatteryLike = { level: number; charging: boolean };
    interface Nav extends Navigator {
      getBattery?: () => Promise<BatteryLike>;
    }
    (navigator as Nav).getBattery?.().then((b) => {
      const pct = Math.round(b.level * 100);
      return import("./speech").then(({ speak }) =>
        speak(`Power reserves at ${pct} percent, ${b.charging ? "and charging" : ""}.`),
      );
    });
  },
};
