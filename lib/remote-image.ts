/** Google-hosted demo assets often return 400 to Next.js image optimization. */
export function shouldBypassImageOptimization(src: string): boolean {
  return (
    src.includes("googleusercontent.com") ||
    src.includes("google.com/aida-public")
  );
}
