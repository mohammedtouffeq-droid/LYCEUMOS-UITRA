'use client';

import React, {createContext, useContext, useId, type ReactNode, type LabelHTMLAttributes, type HTMLAttributes} from 'react';

export interface FormFieldContextValue {
  fieldId: string;
  descriptionId: string;
  errorId: string;
  isRequired: boolean;
  isInvalid: boolean;
  isSubmitting: boolean;
  hasDescription: boolean;
  hasError: boolean;
  setHasDescription: (has: boolean) => void;
  setHasError: (has: boolean) => void;
}

const FormFieldContext = createContext<FormFieldContextValue | null>(null);

export interface FormFieldProps {
  id?: string;
  isRequired?: boolean;
  isInvalid?: boolean;
  isSubmitting?: boolean;
  children: ReactNode;
  className?: string;
}

/**
 * FormField: Context provider connecting labels, descriptions, and errors with form inputs.
 */
export function FormField({
  id: customId,
  isRequired = false,
  isInvalid = false,
  isSubmitting = false,
  children,
  className = 'form-field',
}: FormFieldProps) {
  const generatedId = useId();
  const fieldId = customId || `ly-field-${generatedId.replace(/:/g, '')}`;
  const descriptionId = `${fieldId}-desc`;
  const errorId = `${fieldId}-err`;

  const [hasDescription, setHasDescription] = React.useState(false);
  const [hasError, setHasError] = React.useState(false);

  return (
    <FormFieldContext.Provider
      value={{
        fieldId,
        descriptionId,
        errorId,
        isRequired,
        isInvalid,
        isSubmitting,
        hasDescription,
        hasError,
        setHasDescription,
        setHasError,
      }}
    >
      <div className={className}>{children}</div>
    </FormFieldContext.Provider>
  );
}

/**
 * Hook to retrieve accessibility attributes for the input/control element.
 */
export function useFormField() {
  const context = useContext(FormFieldContext);
  if (!context) {
    throw new Error('useFormField must be used within a FormField');
  }

  const {fieldId, descriptionId, errorId, isRequired, isInvalid, isSubmitting, hasDescription, hasError} = context;

  const describedBy = [
    hasDescription ? descriptionId : null,
    hasError || isInvalid ? errorId : null,
  ].filter(Boolean).join(' ') || undefined;

  return {
    id: fieldId,
    'aria-describedby': describedBy,
    'aria-invalid': isInvalid || undefined,
    'aria-required': isRequired || undefined,
    disabled: isSubmitting || undefined,
    fieldId,
    descriptionId,
    errorId,
  };
}

export interface FormLabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  children: ReactNode;
}

export function FormLabel({children, className = 'form-label', ...rest}: FormLabelProps) {
  const context = useContext(FormFieldContext);
  const fieldId = context?.fieldId;
  const isRequired = context?.isRequired;

  return (
    <label htmlFor={fieldId} className={className} {...rest}>
      {children}
      {isRequired && (
        <span aria-hidden="true" style={{color: 'var(--ly-color-error-base)', marginInlineStart: '4px'}}>
          *
        </span>
      )}
    </label>
  );
}

export interface FormDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {
  children: ReactNode;
}

export function FormDescription({children, className = 'form-description', ...rest}: FormDescriptionProps) {
  const context = useContext(FormFieldContext);
  const descriptionId = context?.descriptionId;
  const setHasDescription = context?.setHasDescription;

  React.useEffect(() => {
    setHasDescription?.(true);
    return () => setHasDescription?.(false);
  }, [setHasDescription]);

  return (
    <p id={descriptionId} className={className} {...rest}>
      {children}
    </p>
  );
}

export interface FormErrorProps extends HTMLAttributes<HTMLParagraphElement> {
  children?: ReactNode;
}

export function FormError({children, className = 'form-error', ...rest}: FormErrorProps) {
  const context = useContext(FormFieldContext);
  const errorId = context?.errorId;
  const isInvalid = context?.isInvalid;
  const setHasError = context?.setHasError;

  const hasContent = Boolean(children || isInvalid);

  React.useEffect(() => {
    setHasError?.(hasContent);
    return () => setHasError?.(false);
  }, [hasContent, setHasError]);

  if (!hasContent) return null;

  return (
    <p id={errorId} role="alert" aria-live="polite" className={className} {...rest}>
      {children}
    </p>
  );
}
