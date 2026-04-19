import React, { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  Col,
  DatePicker,
  Input,
  Popconfirm,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import { DeleteOutlined, EditOutlined, FilePdfOutlined, SearchOutlined, UploadOutlined } from '@ant-design/icons';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import dayjs from 'dayjs';
import api from '../services/api';
import AddExpenseModal from '../components/AddExpenseModal';
import { EXPENSE_CATEGORIES } from '../constants';
import type { Expense, ExpenseListResponse } from '../types';
import { exportExpensesAsCsv, openPrintableSummary } from '../utils/export';

const { RangePicker } = DatePicker;
const { Title, Paragraph, Text } = Typography;

type SortField = 'date' | 'amount' | 'createdAt';
type SortOrder = 'asc' | 'desc';

const Transactions: React.FC = () => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [category, setCategory] = useState<string | undefined>();
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null] | null>(null);
  const [sortBy, setSortBy] = useState<SortField>('date');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const filters = useMemo(
    () => ({
      page,
      pageSize,
      search: searchText || undefined,
      category,
      startDate: dateRange?.[0]?.format('YYYY-MM-DD'),
      endDate: dateRange?.[1]?.format('YYYY-MM-DD'),
      sortBy,
      sortOrder,
    }),
    [category, dateRange, page, pageSize, searchText, sortBy, sortOrder],
  );

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const response = await api.get<ExpenseListResponse>('/expenses', { params: filters });
      setExpenses(response.data.items);
      setTotal(response.data.total);
    } catch {
      message.error('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, [filters]);

  useEffect(() => {
    const handler = () => fetchExpenses();
    window.addEventListener('expenses-updated', handler);
    return () => window.removeEventListener('expenses-updated', handler);
  }, [filters]);

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/expenses/${id}`);
      message.success('Expense deleted');
      window.dispatchEvent(new Event('expenses-updated'));
    } catch {
      message.error('Failed to delete expense');
    }
  };

  const exportFilteredCsv = async () => {
    try {
      const response = await api.get<ExpenseListResponse>('/expenses', {
        params: { ...filters, page: 1, pageSize: 500 },
      });
      exportExpensesAsCsv(response.data.items);
    } catch {
      message.error('Failed to export CSV');
    }
  };

  const exportPdf = async () => {
    try {
      const response = await api.get<ExpenseListResponse>('/expenses', {
        params: { ...filters, page: 1, pageSize: 100 },
      });

      openPrintableSummary({
        title: 'Transactions summary',
        subtitle: `${dayjs().format('MMMM D, YYYY')} · Filtered view`,
        sections: [
          {
            heading: 'Applied filters',
            content: `<p>Category: ${category || 'All'}<br/>Search: ${searchText || 'None'}<br/>Sort: ${sortBy} (${sortOrder})</p>`,
          },
          {
            heading: 'Transactions',
            content: `<ul>${response.data.items
              .map(
                (expense) =>
                  `<li>${dayjs(expense.date).format('MMM D, YYYY')} · ${expense.category} · $${expense.amount.toFixed(
                    2,
                  )} · ${expense.notes || 'No notes'}</li>`,
              )
              .join('')}</ul>`,
          },
        ],
      });
    } catch {
      message.error('Failed to export PDF summary');
    }
  };

  const columns = useMemo<ColumnsType<Expense>>(
    () => [
      {
        title: 'Date',
        dataIndex: 'date',
        key: 'date',
        render: (value: string) => dayjs(value).format('MMM D, YYYY'),
      },
      {
        title: 'Category',
        dataIndex: 'category',
        key: 'category',
        render: (value: string, record) => (
          <Space>
            <Tag color="blue">{value}</Tag>
            {record.recurringFlag && <Tag color="processing">Recurring</Tag>}
          </Space>
        ),
      },
      {
        title: 'Amount',
        dataIndex: 'amount',
        key: 'amount',
        render: (value: number) => <span className="expense-value">${value.toFixed(2)}</span>,
      },
      {
        title: 'Notes',
        dataIndex: 'notes',
        key: 'notes',
        render: (value?: string | null) => <Text className="muted-text">{value || 'No notes'}</Text>,
      },
      {
        title: 'Actions',
        key: 'actions',
        render: (_, record) => (
          <Space>
            <Button icon={<EditOutlined />} className="glass-button" onClick={() => setEditingExpense(record)} />
            <Popconfirm title="Delete expense?" onConfirm={() => handleDelete(record.id)}>
              <Button danger icon={<DeleteOutlined />} />
            </Popconfirm>
          </Space>
        ),
      },
    ],
    [],
  );

  const handleTableChange = (pagination: TablePaginationConfig) => {
    setPage(pagination.current || 1);
    setPageSize(pagination.pageSize || 10);
  };

  return (
    <div className="stack-gap">
      <Card className="glass-card hero-strip">
        <div>
          <Title level={2} style={{ marginBottom: 8 }}>
            Transaction center
          </Title>
          <Paragraph className="muted-text" style={{ marginBottom: 0 }}>
            Filter by range, category, keyword, or amount/date sorting, then export a clean report in one click.
          </Paragraph>
        </div>

        <Space wrap>
          <Button icon={<UploadOutlined />} className="glass-button" onClick={exportFilteredCsv}>
            Export CSV
          </Button>
          <Button icon={<FilePdfOutlined />} type="primary" className="gradient-button" onClick={exportPdf}>
            Export PDF
          </Button>
        </Space>
      </Card>

      <Card className="glass-card">
        <Row gutter={[16, 16]}>
          <Col xs={24} md={12} xl={6}>
            <Input
              size="large"
              prefix={<SearchOutlined />}
              placeholder="Search category or notes"
              value={searchText}
              onChange={(event) => {
                setPage(1);
                setSearchText(event.target.value);
              }}
            />
          </Col>
          <Col xs={24} md={12} xl={5}>
            <Select
              allowClear
              size="large"
              placeholder="Category"
              value={category}
              onChange={(value) => {
                setPage(1);
                setCategory(value);
              }}
              style={{ width: '100%' }}
              options={EXPENSE_CATEGORIES.map((item) => ({ label: item, value: item }))}
            />
          </Col>
          <Col xs={24} md={12} xl={7}>
            <RangePicker
              size="large"
              style={{ width: '100%' }}
              value={dateRange}
              onChange={(value) => {
                setPage(1);
                setDateRange((value as [dayjs.Dayjs | null, dayjs.Dayjs | null] | null) || null);
              }}
            />
          </Col>
          <Col xs={12} md={6} xl={3}>
            <Select
              size="large"
              value={sortBy}
              onChange={(value) => setSortBy(value)}
              style={{ width: '100%' }}
              options={[
                { label: 'Sort by date', value: 'date' },
                { label: 'Sort by amount', value: 'amount' },
                { label: 'Sort by created', value: 'createdAt' },
              ]}
            />
          </Col>
          <Col xs={12} md={6} xl={3}>
            <Select
              size="large"
              value={sortOrder}
              onChange={(value) => setSortOrder(value)}
              style={{ width: '100%' }}
              options={[
                { label: 'Descending', value: 'desc' },
                { label: 'Ascending', value: 'asc' },
              ]}
            />
          </Col>
        </Row>
      </Card>

      <Card className="glass-card">
        <Table
          columns={columns}
          dataSource={expenses}
          rowKey="id"
          loading={loading}
          pagination={{ current: page, pageSize, total, showSizeChanger: true }}
          onChange={handleTableChange}
          scroll={{ x: 880 }}
        />
      </Card>

      <AddExpenseModal
        open={Boolean(editingExpense)}
        expense={editingExpense}
        onClose={() => setEditingExpense(null)}
        onSuccess={() => {
          setEditingExpense(null);
          window.dispatchEvent(new Event('expenses-updated'));
        }}
      />
    </div>
  );
};

export default Transactions;
