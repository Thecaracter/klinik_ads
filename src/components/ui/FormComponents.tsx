import React from 'react';
import { motion } from 'framer-motion';
import clsx from 'clsx';
import { cva, type VariantProps } from 'class-variance-authority';

const inputVariants = cva(
  'w-full px-4 py-3 rounded-xl font-medium transition-all duration-200 placeholder:text-slate-400',
  {
    variants: {
      variant: {
        default: 'bg-slate-50 border border-slate-200 text-slate-900 hover:bg-slate-100 focus:bg-white focus:ring-2 focus:ring-primary/30 focus:border-primary',
        error: 'bg-red-50 border border-red-300 text-slate-900 focus:bg-white focus:ring-2 focus:ring-red-500/30 focus:border-red-500',
      },
      size: {
        sm: 'text-sm',
        md: 'text-base',
        lg: 'text-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

const labelVariants = cva(
  'block font-bold text-slate-900 mb-2 transition-colors duration-200',
  {
    variants: {
      size: {
        sm: 'text-xs uppercase tracking-widest',
        md: 'text-sm uppercase tracking-wide',
        lg: 'text-base',
      },
    },
    defaultVariants: {
      size: 'md',
    },
  }
);

export interface FormFieldProps extends VariantProps<typeof inputVariants> {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  required?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}

export function FormField({
  label,
  htmlFor,
  error,
  hint,
  required,
  disabled,
  variant = error ? 'error' : 'default',
  size = 'md',
  children,
}: FormFieldProps) {
  return (
    <motion.div
      className="flex flex-col gap-1.5"
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      viewport={{ once: true }}
    >
      <label htmlFor={htmlFor} className={labelVariants({ size })}>
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>

      {children}

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -5 }}
          transition={{ duration: 0.2 }}
          className="flex items-center gap-1.5 text-xs font-semibold text-red-600"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            className="w-3 h-3 flex-shrink-0"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          {error}
        </motion.div>
      )}

      {hint && !error && (
        <p className="text-xs text-slate-500 font-medium">{hint}</p>
      )}
    </motion.div>
  );
}

export interface FormInputProps
  extends React.InputHTMLAttributes<HTMLInputElement>,
    VariantProps<typeof inputVariants> {}

export const FormInput = motion.create(
  React.forwardRef<HTMLInputElement, FormInputProps>(
    ({ variant, size, className, ...props }, ref) => (
      <input
        ref={ref}
        className={clsx(inputVariants({ variant, size }), className)}
        {...props}
      />
    )
  )
);

FormInput.displayName = 'FormInput';

export interface FormSelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement>,
    VariantProps<typeof inputVariants> {}

export const FormSelect = motion.create(
  React.forwardRef<HTMLSelectElement, FormSelectProps>(
    ({ variant, size, className, ...props }, ref) => (
      <select
        ref={ref}
        className={clsx(
          inputVariants({ variant, size }),
          'appearance-none cursor-pointer pr-8 bg-[image:url(\'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="none" stroke="%239CA3AF"><polyline points="6 8 10 12 14 8"></polyline></svg>\')] bg-no-repeat bg-right-3 bg-center',
          className
        )}
        {...props}
      />
    )
  )
);

FormSelect.displayName = 'FormSelect';

export interface FormTextAreaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    VariantProps<typeof inputVariants> {}

export const FormTextArea = motion.create(
  React.forwardRef<HTMLTextAreaElement, FormTextAreaProps>(
    ({ variant, size, className, ...props }, ref) => (
      <textarea
        ref={ref}
        className={clsx(
          inputVariants({ variant, size }),
          'resize-none',
          className
        )}
        {...props}
      />
    )
  )
);

FormTextArea.displayName = 'FormTextArea';

export interface FormButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  isLoading?: boolean;
  loadingText?: string;
}

export const FormButton = motion.create(
  React.forwardRef<HTMLButtonElement, FormButtonProps>(
    ({ isLoading, loadingText, children, disabled, className, ...props }, ref) => (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={clsx(
          'relative px-6 py-3 rounded-xl font-bold text-white transition-all duration-300',
          'bg-primary hover:bg-primary-dark disabled:bg-slate-300 disabled:cursor-not-allowed',
          'shadow-lg hover:shadow-xl hover:-translate-y-0.5 disabled:shadow-none disabled:translate-y-0',
          className
        )}
        whileHover={{ y: -2 }}
        whileTap={{ y: 0 }}
        {...props}
      >
        {isLoading ? (
          <span className="flex items-center gap-2 justify-center">
            <svg
              className="w-4 h-4 animate-spin"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            {loadingText || 'Processing...'}
          </span>
        ) : (
          children
        )}
      </button>
    )
  )
);

FormButton.displayName = 'FormButton';
