import machine from "@/assets/clock-in-machine-clean.png.asset.json";
import logo from "@/assets/shift-fight-logo.png.asset.json";

/** One card and one card-free body, shared by customisation and resume. */
export function PunchMachine({ punched = false, resume = false }: { punched?: boolean; resume?: boolean }) {
  return <div className={`custom-machine relative shrink-0 ${resume ? "mx-auto mt-8" : ""} ${punched ? "custom-punched" : ""}`} role="img" aria-label={punched ? "Time card punched" : resume ? "Time punch machine with timecard" : "Time punch machine"}>
    <div className="custom-card-slot absolute"><div className="custom-timecard absolute"><img src={logo.url} alt="" width={80} height={36} className="w-full" /><div className="custom-barcode" />{punched && <span className="custom-card-stamp" data-punch-stamp>Clocked in<br />07:00</span>}</div></div>
    <img src={machine.url} alt="" width={193} height={162} className="custom-machine-body absolute bottom-0 w-full [image-rendering:pixelated]" />
    {!resume && <span className="custom-machine-light absolute" />}
  </div>;
}