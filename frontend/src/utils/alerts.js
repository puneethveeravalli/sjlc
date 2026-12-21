import Swal from 'sweetalert2';

const PRIMARY = '#7A1818';

// Success popup (use after Publish, Save, Create, Update, etc.)
export const showSuccess = (title = 'Success', text = '') =>
  Swal.fire({
    icon: 'success',
    title,
    text,
    confirmButtonColor: PRIMARY,
    timer: 2500,
    timerProgressBar: true,
  });

// Error popup (use inside catch blocks)
export const showError = (title = 'Something went wrong', text = '') =>
  Swal.fire({
    icon: 'error',
    title,
    text,
    confirmButtonColor: PRIMARY,
  });

// Info / warning popup
export const showWarning = (title = 'Warning', text = '') =>
  Swal.fire({
    icon: 'warning',
    title,
    text,
    confirmButtonColor: PRIMARY,
  });

// Confirmation dialog (use instead of window.confirm before Delete / Unpublish / Restore)
export const confirmAction = async ({
  title = 'Are you sure?',
  text = '',
  confirmButtonText = 'Yes, continue',
  isDanger = false,
} = {}) => {
  const result = await Swal.fire({
    icon: 'warning',
    title,
    text,
    showCancelButton: true,
    confirmButtonColor: isDanger ? '#b91c1c' : PRIMARY,
    cancelButtonColor: '#6b7280',
    confirmButtonText,
  });
  return result.isConfirmed;
};