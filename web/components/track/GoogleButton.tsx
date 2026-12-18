import Image from "next/image";

export function GoogleButton({ tr }: { tr: boolean }) {
  return (
    <Image
      unoptimized
      width={283}
      height={50}
      style={{ maxWidth: "100%", height: "auto" }}
      src={"/alocup/wallet/google-" + (tr ? "tr" : "enUS") + ".svg"}
      alt={tr ? "Google Cüzdan'a ekle" : "Add to Google Wallet"}
    />
  );
}
