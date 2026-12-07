// Keep the brand in sync with the favicon and README asset.
export function BrandMark({ size = 32, decorative = true, className = '', style }) {
    return (
        <img class={className} width={size} height={size}
            src={`${import.meta.env.BASE_URL}vortex-mark.svg`} alt={decorative ? '' : 'Vortex'}
            aria-hidden={decorative ? 'true' : undefined} draggable={false} style={style} />
    );
}
