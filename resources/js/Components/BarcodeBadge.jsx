import Barcode from 'react-barcode';

export default function BarcodeBadge({ code, height = 26, width = 1.1, showText = true }) {
    if (!code) return <span className="text-xs text-slate-400">-</span>;

    return (
        <div className="inline-flex flex-col items-center px-2 py-1 rounded-md bg-white border border-slate-200">
            <Barcode
                value={String(code)}
                format="CODE128"
                width={width}
                height={height}
                displayValue={showText}
                fontSize={10}
                margin={2}
                background="transparent"
            />
        </div>
    );
}
