export default function DialogActions({ action, children }) {
  return (
    <form action={action} className="mt-6 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
      {children}
    </form>
  );
}
