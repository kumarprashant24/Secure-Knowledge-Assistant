declare module '@xenova/transformers' {
  export function pipeline(
    task: string,
    model: string,
  ): Promise<
    (text: string, options: { pooling: 'mean'; normalize: boolean }) => Promise<{ data: Float32Array }>
  >;
}