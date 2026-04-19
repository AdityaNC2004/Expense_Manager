import React, { useEffect, useMemo, useState } from 'react';
import { DatePicker, Form, Input, InputNumber, Modal, Select, Switch, message } from 'antd';
import dayjs from 'dayjs';
import api from '../services/api';
import { EXPENSE_CATEGORIES } from '../constants';
import type { Expense } from '../types';

interface AddExpenseModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  expense?: Expense | null;
}

type ExpenseFormValues = {
  amount: number;
  category?: string;
  date: dayjs.Dayjs;
  notes?: string;
  recurringFlag?: boolean;
  recurringDay?: number;
};

const AddExpenseModal: React.FC<AddExpenseModalProps> = ({ open, onClose, onSuccess, expense }) => {
  const [form] = Form.useForm<ExpenseFormValues>();
  const [submitting, setSubmitting] = useState(false);
  const [categoryTouched, setCategoryTouched] = useState(false);
  const notesValue = Form.useWatch('notes', form);
  const isRecurring = Form.useWatch('recurringFlag', form);
  const isEditing = Boolean(expense);

  const initialValues = useMemo(
    () => ({
      amount: expense?.amount,
      category: expense?.category,
      date: expense ? dayjs(expense.date) : dayjs(),
      notes: expense?.notes || '',
      recurringFlag: expense?.recurringFlag ?? false,
      recurringDay: expense ? dayjs(expense.date).date() : dayjs().date(),
    }),
    [expense],
  );

  useEffect(() => {
    if (open) {
      form.setFieldsValue(initialValues);
      setCategoryTouched(false);
    }
  }, [form, initialValues, open]);

  useEffect(() => {
    if (!open || categoryTouched || !notesValue || notesValue.trim().length < 3) {
      return;
    }

    const timeout = window.setTimeout(async () => {
      try {
        const response = await api.get('/expenses/suggest-category', { params: { notes: notesValue } });
        form.setFieldValue('category', response.data.category);
      } catch {
        // Silent fallback keeps form responsive even if suggestion fails.
      }
    }, 350);

    return () => window.clearTimeout(timeout);
  }, [categoryTouched, form, notesValue, open]);

  const handleSubmit = async (values: ExpenseFormValues) => {
    try {
      setSubmitting(true);
      const payload = {
        amount: values.amount,
        category: values.category,
        date: values.date.toISOString(),
        notes: values.notes?.trim() || undefined,
        recurringFlag: values.recurringFlag || false,
        recurringDay: values.recurringFlag ? values.recurringDay : undefined,
      };

      if (isEditing && expense) {
        await api.put(`/expenses/${expense.id}`, payload);
        message.success('Expense updated successfully');
      } else {
        await api.post('/expenses', payload);
        message.success('Expense added successfully');
      }

      onSuccess();
      onClose();
      form.resetFields();
    } catch (error: any) {
      message.error(error?.response?.data?.error || 'Failed to save expense');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={isEditing ? 'Edit expense' : 'Add new expense'}
      open={open}
      onCancel={onClose}
      onOk={() => form.submit()}
      okText={isEditing ? 'Save changes' : 'Add expense'}
      cancelText="Cancel"
      confirmLoading={submitting}
      centered
      className="glass-modal"
      destroyOnHidden
    >
      <Form form={form} layout="vertical" onFinish={handleSubmit} requiredMark={false}>
        <Form.Item
          name="amount"
          label="Amount"
          rules={[{ required: true, message: 'Please enter the amount' }]}
        >
          <InputNumber prefix="$" style={{ width: '100%' }} min={0.01} step={0.01} placeholder="0.00" size="large" />
        </Form.Item>

        <Form.Item
          name="category"
          label="Category"
          rules={[{ required: true, message: 'Please select a category' }]}
        >
          <Select
            placeholder="Select category"
            size="large"
            onChange={() => setCategoryTouched(true)}
            options={EXPENSE_CATEGORIES.map((category) => ({ label: category, value: category }))}
          />
        </Form.Item>

        <Form.Item
          name="date"
          label="Date"
          rules={[{ required: true, message: 'Please select a date' }]}
        >
          <DatePicker style={{ width: '100%' }} size="large" />
        </Form.Item>

        <Form.Item name="notes" label="Notes">
          <Input.TextArea placeholder="Any details..." rows={4} />
        </Form.Item>

        <Form.Item name="recurringFlag" label="Recurring expense" valuePropName="checked">
          <Switch checkedChildren="Yes" unCheckedChildren="No" />
        </Form.Item>

        {isRecurring && (
          <Form.Item
            name="recurringDay"
            label="Recurring day of month"
            rules={[{ required: true, message: 'Choose the recurring day' }]}
          >
            <InputNumber min={1} max={31} style={{ width: '100%' }} size="large" />
          </Form.Item>
        )}
      </Form>
    </Modal>
  );
};

export default AddExpenseModal;
