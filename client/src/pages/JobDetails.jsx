import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Ban, ImagePlus, X } from 'lucide-react';
import { api } from '../api/client';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

const maxImageBytes = 5 * 1024 * 1024;

export default function JobDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [job, setJob] = useState(null);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [approvalForm, setApprovalForm] = useState({
    defectiveQuantity: 0,
    rate: ''
  });
  const [approvalSaving, setApprovalSaving] = useState(false);
  const [approvalError, setApprovalError] = useState('');
  const [waitingReviewSaving, setWaitingReviewSaving] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const [actionModal, setActionModal] = useState(null);
  const [actionValue, setActionValue] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSaving, setActionSaving] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [selectedQuantity, setSelectedQuantity] = useState(1);
  const [applyToAll, setApplyToAll] = useState(false);
  const [operatorSaving, setOperatorSaving] = useState(false);
  const [starting, setStarting] = useState(false);
  const [operatorMessage, setOperatorMessage] = useState('');
  const [operatorError, setOperatorError] = useState('');
  const editSectionRef = useRef(null);
  const firstEditFieldRef = useRef(null);
  const startTriggeredRef = useRef(null);
  const startPromiseRef = useRef(null);
  const skipNextJobSyncRef = useRef(false);

const [form, setForm] = useState({
  quantityNumber: 1,

  settingTimeOnHours: '',
  settingTimeOffHours: '',
  settingTimeMeanHours: '',

  loadingTimeOnHours: '',
  loadingTimeOffHours: '',
  loadingTimeMeanHours: '',

  sparkingTimeOnHours: '',
  sparkingTimeOffHours: '',
  sparkingTimeMeanHours: '',

  sparkingTimeOnDays: '',
  sparkingTimeOffDays: '',

  afterImageData: '',
  afterImageName: '',
  afterImageMimeType: '',

  achievedDimension: '',
  remarks: ''
});

  async function load() {
    setLoading(true);
    setError('');

    try {
      const { data } = await api.get(`/jobs/${id}`);
      setJob(data);
    } catch (err) {
      const message = err.response?.status === 403
        ? 'You do not have access to this job card.'
        : err.response?.status === 404
          ? 'This job card was not found.'
          : 'Could not load this job card. Please try again.';

      setError(message);
      setJob(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    startTriggeredRef.current = null;
    startPromiseRef.current = null;
    skipNextJobSyncRef.current = false;
    load();

    Promise.all([
      api.get('/master/customers'),
      api.get('/master/items')
    ])
      .then(([customerRes, itemRes]) => {
        setCustomers(customerRes.data || []);
        setItems(itemRes.data || []);
      })
      .catch(() => {
        setCustomers([]);
        setItems([]);
      });
  }, [id]);

  useEffect(() => {
    if (!job) return;

    if (skipNextJobSyncRef.current) {
      skipNextJobSyncRef.current = false;
      return;
    }

    setEditForm({
      customerId: job.customerId || '',
      itemId: job.itemId || '',
      drawingNumber: job.drawingNumber || '',
      thickness: job.thickness || '',
      cuttingThickness: job.cuttingThickness || '',
      quantity: job.quantity || 1,
      programNumber: job.programNumber || '',
      instructions: job.instructions || '',
      remarks: job.remarks || '',
      imageData: job.imageData || '',
      imageName: job.imageName || '',
      imageMimeType: job.imageMimeType || '',
      dcNumber: job.dcNumber || '',
      dcDate: job.dcDate ? String(job.dcDate).split('T')[0] : '',
      purchaseOrderNumber: job.purchaseOrderNumber || '',
      purchaseOrderDate: job.purchaseOrderDate
        ? String(job.purchaseOrderDate).split('T')[0]
        : '',
      pathLength: job.pathLength || '',
      rate: job.rate || '',
    });

        const completedEntries =
      job.quantityEntries?.filter(
        entry => entry.completedAt
      ) || [];

    const firstIncompleteQuantity =
      Array.from(
        {
          length: Number(job.quantity || 1)
        },
        (_, index) => index + 1
      ).find(
        quantityNumber =>
          !completedEntries.some(
            entry =>
              entry.quantityNumber ===
              quantityNumber
          )
      ) || 1;

    setSelectedQuantity(
      firstIncompleteQuantity
    );

    const selectedEntry =
      job.quantityEntries?.find(
        entry =>
          entry.quantityNumber ===
          firstIncompleteQuantity
      );

    if (selectedEntry) {
      setForm(
        formFromQuantityEntry(
          selectedEntry
        )
      );
    } else {
      setForm(
        emptyOperatorForm(
          firstIncompleteQuantity
        )
      );
    }

    setApplyToAll(false);
    setOperatorMessage('');
    setOperatorError('');
  }, [job]);

  function openAction(actionName) {
    setActionError('');
    setActionValue('');
    setActionModal(actionName);
  }

  async function action(actionName, value) {
    let response;

    if (actionName === 'SAVE') {
      response = await api.post(`/jobs/${id}/action`, {
        action: actionName,
        quantityNumber: selectedQuantity,
        applyToAll,
        ...form
      });
    } else if (actionName === 'APPROVE') {
      response = await api.post(`/jobs/${id}/action`, {
        action: actionName,
        rate: value
      });
    }

    if (actionName === 'APPROVE' || actionName === 'SAVE') {
      await load();
    }

    return response;
  }

  function ensureJobStarted({ showAlertOnError = false } = {}) {
    if (!job || !canOperatorStart) {
      return startPromiseRef.current || Promise.resolve(job);
    }

    if (startTriggeredRef.current === job.id && startPromiseRef.current) {
      return startPromiseRef.current;
    }

    if (startTriggeredRef.current === job.id) {
      return Promise.resolve(job);
    }

    startTriggeredRef.current = job.id;
    const promise = api
      .post(`/jobs/${id}/start`)
      .then(({ data }) => {
        skipNextJobSyncRef.current = true;
        setJob(prev =>
          prev
            ? {
                ...prev,
                status: data.status,
                startedAt: data.startedAt
              }
            : data
        );
        return data;
      })
      .catch((err) => {
        startTriggeredRef.current = null;
        if (showAlertOnError) {
          alert(err.response?.data?.message || 'Could not start this job card.');
        }
        return null;
      })
      .finally(() => {
        if (startPromiseRef.current === promise) {
          startPromiseRef.current = null;
        }
      });

    startPromiseRef.current = promise;
    return promise;
  }

  async function handleStartJob() {
    setStarting(true);
    try {
      await ensureJobStarted({ showAlertOnError: true });
    } finally {
      setStarting(false);
    }
  }

  async function handleApprovalSubmit(e) {
    e.preventDefault();
    setApprovalSaving(true);
    setApprovalError('');

    try {
      const defQty = Number(approvalForm.defectiveQuantity || 0);
      if (!Number.isInteger(defQty) || defQty < 0) {
        setApprovalError('Total Defected must be a non-negative whole number.');
        setApprovalSaving(false);
        return;
      }
      if (defQty > Number(job.quantity || 0)) {
        setApprovalError(`Total Defected cannot exceed Total Quantity (${job.quantity}).`);
        setApprovalSaving(false);
        return;
      }
      if (!approvalForm.rate || Number(approvalForm.rate) <= 0) {
        setApprovalError('Please enter a valid rate.');
        setApprovalSaving(false);
        return;
      }

      await api.post(`/jobs/${id}/action`, {
        action: 'APPROVE',
        rate: Number(approvalForm.rate),
        defectiveQuantity: defQty
      });

      setShowApprovalModal(false);
      await load();
    } catch (err) {
      setApprovalError(err.response?.data?.message || 'Could not complete and approve job card.');
    } finally {
      setApprovalSaving(false);
    }
  }

  async function handleWaitForReview() {
    setWaitingReviewSaving(true);
    try {
      await api.post(`/jobs/${id}/action`, {
        action: 'WAIT_FOR_REVIEW'
      });
      await load();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not place job card in review.');
    } finally {
      setWaitingReviewSaving(false);
    }
  }

  async function submitAction(e) {
    e.preventDefault();

    setActionSaving(true);
    setActionError('');

    try {
      await action(actionModal, actionValue);

      setActionModal(null);
    } catch (err) {
      setActionError(
        err.response?.data?.message ||
        'Could not update this job card.'
      );
    } finally {
      setActionSaving(false);
    }
  }

  async function cancelJob() {
    setCancelling(true);
    setCancelError('');

    try {
      const { data } = await api.post(`/jobs/${id}/cancel`);

      setJob(data);
      setEditing(false);
      setShowCancelModal(false);
    } catch (err) {
      setCancelError(
        err.response?.data?.message ||
        'Could not cancel this job card. Please try again.'
      );
    } finally {
      setCancelling(false);
    }
  }

  function linkedCustomerIdForItem(itemId) {
    const item = items.find(item => item.id === itemId);
    return item?.vendorCustomerId || '';
  }

  function selectEditItem(itemId) {
    setEditForm({
      ...editForm,
      itemId,
      customerId:
        editForm.customerId ||
        linkedCustomerIdForItem(itemId)
    });
  }

  function handleAfterImage(file) {
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    alert('Please choose an image file.');
    return;
  }

  if (file.size > maxImageBytes) {
    alert('Please choose an image below 5 MB.');
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    ensureJobStarted();
    setForm({
      ...form,
      afterImageData: reader.result,
      afterImageName: file.name,
      afterImageMimeType: file.type
    });
  };

  reader.readAsDataURL(file);
}

function removeAfterImage() {
  setForm({
    ...form,
    afterImageData: '',
    afterImageName: '',
    afterImageMimeType: ''
  });
}

  function handleEditImage(file) {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please choose an image file.');
      return;
    }

    if (file.size > maxImageBytes) {
      alert('Please choose an image below 5 MB.');
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setEditForm({
        ...editForm,
        imageData: reader.result,
        imageName: file.name,
        imageMimeType: file.type
      });
    };

    reader.readAsDataURL(file);
  }

  function removeEditImage() {
    setEditForm({
      ...editForm,
      imageData: null,
      imageName: null,
      imageMimeType: null
    });
  }

  function openEdit() {
    if (editing) {
      setEditing(false);
      return;
    }

    setEditing(true);

    setTimeout(() => {
      editSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });

      firstEditFieldRef.current?.focus();
    }, 0);
  }

  async function saveEdit(e) {
    e.preventDefault();

    await api.patch(`/jobs/${id}`, {
      ...editForm,
      customerId: editForm.customerId || null
    });

    setEditing(false);
    await load();
  }

  if (loading) {
    return <p>Loading...</p>;
  }

  if (error) {
    return (
      <div className="card">
        <h1 className="text-xl font-black text-slate-950">
          Job card unavailable
        </h1>

        <p className="mt-2 text-sm font-semibold text-slate-500">
          {error}
        </p>

        <Link
          className="btn btn-primary mt-5"
          to="/jobs"
        >
          Back to Job Cards
        </Link>
      </div>
    );
  }

  if (!job) return null;

  const canCancel =
    ['SUPER_ADMIN', 'ADMIN'].includes(user?.role) &&
    job.status !== 'CANCELLED';

  const isCancelled = job.status === 'CANCELLED';

  const isReadOnly =
    isCancelled ||
    job.status === 'COMPLETED';

  const isAdmin =
    ['SUPER_ADMIN', 'ADMIN'].includes(user?.role);

  const canOperatorComplete =
    !isAdmin &&
    !isReadOnly &&
    ['ASSIGNED', 'IN_PROGRESS'].includes(job.status);

  const canOperatorStart =
    canOperatorComplete && !job.startedAt;

  const canApprove =
    isAdmin &&
    ['PENDING_APPROVAL', 'WAITING_FOR_REVIEW'].includes(job.status);

  const formatTimestamp = (value, fallback) => {
    if (!value) return fallback;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime())
      ? fallback
      : parsed.toLocaleString();
  };

  const formatJobDuration = (startedAt, endedAt) => {
    if (!startedAt || !endedAt) return null;
    const startMs = new Date(startedAt).getTime();
    const endMs = new Date(endedAt).getTime();
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) {
      return null;
    }

    const totalSeconds = Math.floor((endMs - startMs) / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    const parts = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0 || days > 0) parts.push(`${hours}h`);
    if (minutes > 0 || hours > 0 || days > 0) parts.push(`${minutes}m`);
    parts.push(`${seconds}s`);
    return parts.join(' ');
  };

  const renderJobCardTimestamps = () => {
    const totalDuration = formatJobDuration(job.startedAt, job.endedAt);

    return (
      <div
        className={`mb-4 grid gap-3 sm:grid-cols-2 ${
          totalDuration ? 'lg:grid-cols-3' : ''
        }`}
      >
        <div className="rounded-xl bg-gray-50 p-3">
          <p className="text-xs font-bold uppercase text-gray-500">
            Job Card Start Date &amp; Time
          </p>

          <p className="mt-1 font-bold text-gray-900">
            {formatTimestamp(job.startedAt, 'Not Started')}
          </p>
        </div>

        <div className="rounded-xl bg-gray-50 p-3">
          <p className="text-xs font-bold uppercase text-gray-500">
            Job Card End Date &amp; Time
          </p>

          <p className="mt-1 font-bold text-gray-900">
            {formatTimestamp(job.endedAt, 'Not Completed')}
          </p>
        </div>

        {totalDuration && (
          <div className="rounded-xl bg-gray-50 p-3">
            <p className="text-xs font-bold uppercase text-gray-500">
              Total Duration
            </p>

            <p className="mt-1 font-black text-gray-900">
              {totalDuration}
            </p>
          </div>
        )}
      </div>
    );
  };

  const toMinutes = (hours) => {
    const value = Number(hours || 0);

    return Number.isFinite(value)
      ? Math.round(value * 60)
      : 0;
  };

  const meanHours = (onValue, offValue) => {
    if (
      onValue === '' ||
      onValue === null ||
      onValue === undefined ||
      offValue === '' ||
      offValue === null ||
      offValue === undefined
    ) {
      return '';
    }

    const on = Number(onValue);
    const off = Number(offValue);

    if (
      !Number.isFinite(on) ||
      !Number.isFinite(off)
    ) {
      return '';
    }

    return Math.max(
      0,
      Number((off - on).toFixed(2))
    );
  };

  /*
   * Sparking Mean:
   *
   * 1. If ON + OFF hours are filled:
   *    calculate the Mean automatically.
   *
   * 2. If ON/OFF hours are not both filled:
   *    return empty so that a manually entered Mean
   *    is preserved.
   *
   * 3. If ON days + OFF days are also filled:
   *    include the day difference in the calculation.
   */
const sparkingMeanHours = (next) => {
  const onValue = next.sparkingTimeOnHours;
  const offValue = next.sparkingTimeOffHours;

  if (
    onValue === '' ||
    onValue === null ||
    onValue === undefined ||
    offValue === '' ||
    offValue === null ||
    offValue === undefined
  ) {
    return '';
  }

  const on = Number(onValue);
  const off = Number(offValue);

  if (!Number.isFinite(on) || !Number.isFinite(off)) {
    return '';
  }

  return Math.max(0, Number((off - on).toFixed(2)));
};

const sparkingDaysDifference = (next) => {
  const onValue = next.sparkingTimeOnDays;
  const offValue = next.sparkingTimeOffDays;

  if (
    onValue === '' ||
    onValue === null ||
    onValue === undefined ||
    offValue === '' ||
    offValue === null ||
    offValue === undefined
  ) {
    return '';
  }

  const on = Number(onValue);
  const off = Number(offValue);

  if (!Number.isFinite(on) || !Number.isFinite(off)) {
    return '';
  }

  return Math.max(0, off - on);
};

const formatHoursMinutes = (hours) => {
  if (
    hours === '' ||
    hours === null ||
    hours === undefined
  ) {
    return '';
  }

  const totalMinutes = Math.round(Number(hours) * 60);

  if (!Number.isFinite(totalMinutes)) {
    return '';
  }

  const wholeHours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${Number(hours).toFixed(2)} hours (${totalMinutes} minutes)`;
};



  const emptyOperatorForm = (quantityNumber) => ({
  quantityNumber,

  settingTimeOnHours: '',
  settingTimeOffHours: '',
  settingTimeMeanHours: '',

  loadingTimeOnHours: '',
  loadingTimeOffHours: '',
  loadingTimeMeanHours: '',

  sparkingTimeOnHours: '',
  sparkingTimeOffHours: '',
  sparkingTimeMeanHours: '',

  sparkingTimeOnDays: '',
  sparkingTimeOffDays: '',

  afterImageData: '',
  afterImageName: '',
  afterImageMimeType: '',

  achievedDimension: '',
  remarks: '',
  isDefective: false,
  defectRemark: ''
});


const formFromQuantityEntry = (entry) => ({
  quantityNumber: entry.quantityNumber,

  settingTimeOnHours:
    entry.settingTimeOnHours ?? '',

  settingTimeOffHours:
    entry.settingTimeOffHours ?? '',

  settingTimeMeanHours:
    entry.settingTimeMeanHours ?? '',

  loadingTimeOnHours:
    entry.loadingTimeOnHours ?? '',

  loadingTimeOffHours:
    entry.loadingTimeOffHours ?? '',

  loadingTimeMeanHours:
    entry.loadingTimeMeanHours ?? '',

  sparkingTimeOnHours:
    entry.sparkingTimeOnHours ?? '',

  sparkingTimeOffHours:
    entry.sparkingTimeOffHours ?? '',

  sparkingTimeMeanHours:
    entry.sparkingTimeMeanHours ?? '',

  sparkingTimeOnDays:
    entry.sparkingTimeOnDays ?? '',

  sparkingTimeOffDays:
    entry.sparkingTimeOffDays ?? '',

  afterImageData:
    entry.afterImageData ?? '',

  afterImageName:
    entry.afterImageName ?? '',

  afterImageMimeType:
    entry.afterImageMimeType ?? '',

  achievedDimension:
    entry.achievedDimension ?? '',

  remarks:
    entry.remarks ?? '',

  isDefective:
    Boolean(entry.isDefective),

  defectRemark:
    entry.defectRemark ?? ''
});


const getQuantityEntry = (quantityNumber) => {
  return (
    job?.quantityEntries?.find(
      entry =>
        entry.quantityNumber ===
        Number(quantityNumber)
    ) || null
  );
};


const getEligibleQuantities = () => {
  const completedEntries = job?.quantityEntries?.filter(entry => entry.completedAt) || [];
  const totalQty = Number(job?.quantity || 1);
  return Array.from({ length: totalQty }, (_, index) => index + 1)
    .filter(qNum => !completedEntries.some(entry => entry.quantityNumber === qNum));
};

const handleApplyToAllChange = (e) => {
  const willCheck = e.target.checked;
  setOperatorError('');
  setOperatorMessage('');

  if (!willCheck) {
    setApplyToAll(false);
    return;
  }

  const eligible = getEligibleQuantities();
  if (eligible.length === 0) {
    const msg = 'No incomplete quantities are available to update.';
    setOperatorError(msg);
    alert(msg);
    setApplyToAll(false);
    return;
  }

  const count = eligible.length;
  const qtyWord = count === 1 ? 'quantity' : 'quantities';
  const confirmed = window.confirm(
    `Apply these values to all ${count} ${qtyWord}? Each quantity will retain its own completion record.`
  );

  if (confirmed) {
    setApplyToAll(true);
  } else {
    setApplyToAll(false);
  }
};

const handleOperatorSubmit = async () => {
  setOperatorSaving(true);
  setOperatorError('');
  setOperatorMessage('');

  try {
    if (startPromiseRef.current) {
      await startPromiseRef.current;
    }

    const res = await api.post(`/jobs/${id}/action`, {
      action: 'SAVE',
      quantityNumber: selectedQuantity,
      applyToAll,
      ...form
    });

    if (applyToAll && res.data?.message) {
      setOperatorMessage(res.data.message);
    } else {
      setOperatorMessage(`Quantity ${selectedQuantity} completed successfully.`);
    }

    setApplyToAll(false);
    await load();
  } catch (err) {
    const msg = err.response?.data?.message || 'Could not complete operator entry.';
    setOperatorError(msg);
    alert(msg);
  } finally {
    setOperatorSaving(false);
  }
};

const handleQuantityChange = (value) => {
  const quantityNumber = Number(value);

  setSelectedQuantity(quantityNumber);
  setApplyToAll(false);
  setOperatorMessage('');
  setOperatorError('');

  const entry =
    getQuantityEntry(quantityNumber);

  if (entry) {
    setForm(
      formFromQuantityEntry(entry)
    );
  } else {
    setForm(
      emptyOperatorForm(quantityNumber)
    );
  }
};

  /*
   * Timing input behavior:
   *
   * Setting / Loading:
   *   ON + OFF -> Mean automatically calculated.
   *
   * Sparking:
   *   Mean can be entered manually.
   *   ON + OFF -> Mean automatically calculated.
   *
   * Important:
   * If the user already entered a manual Sparking Mean
   * and only one of ON/OFF is filled, the manual Mean
   * will NOT be cleared.
   */
  const setTimingValue = (field, value, key) => {
    ensureJobStarted();

    const next = {
      ...form,
      [field]: value
    };

    const meanField =
      `${key}TimeMeanHours`;

    if (key === 'sparking') {
      /*
       * Mean is manually editable for Sparking.
       * Only calculate it automatically when the user
       * changes ON, OFF, ON DAYS or OFF DAYS.
       */
      if (field !== meanField) {
        const calculatedMean =
          sparkingMeanHours(next);

        if (calculatedMean !== '') {
          next[meanField] = calculatedMean;
        }
      }
    } else {
      /*
       * Existing Setting and Loading behavior:
       * Mean is automatically calculated from ON and OFF.
       */
      next[meanField] = meanHours(
        next[`${key}TimeOnHours`],
        next[`${key}TimeOffHours`]
      );
    }

    setForm(next);
  };

  return (
    <div className="space-y-6">

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-black">
            {job.jobCardNumber}
          </h1>

          <p className="text-gray-500 mt-1">
            {job.item?.itemName || 'No item'} |
            {' '}
            {job.customer?.name || 'No customer'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canOperatorStart && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleStartJob}
              disabled={starting}
            >
              {starting ? 'Starting...' : 'Start Job'}
            </button>
          )}

          {isAdmin && job.status === 'COMPLETED' && (job.defectiveQuantity || 0) > 0 && !job.isReworkResolved && (
            <button
              type="button"
              className="btn bg-orange-600 text-white hover:bg-orange-700 shadow-soft shadow-orange-200"
              onClick={() => navigate(`/create-job?originalJobCardId=${job.id}`)}
            >
              Create Rework Job Card
            </button>
          )}

          {canApprove && (
            <>
              <button
                type="button"
                className="btn border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100 shadow-soft"
                onClick={handleWaitForReview}
                disabled={waitingReviewSaving}
              >
                {waitingReviewSaving ? 'Updating...' : 'Wait For Review'}
              </button>

              <button
                type="button"
                className="btn bg-emerald-600 text-white hover:bg-emerald-700 shadow-soft shadow-emerald-200"
                onClick={() => {
                  setApprovalError('');
                  setApprovalForm({
                    defectiveQuantity: job.defectiveQuantity ?? 0,
                    rate: job.rate || ''
                  });
                  setShowApprovalModal(true);
                }}
              >
                Fully Completed
              </button>
            </>
          )}

          {canCancel && (
            <button
              type="button"
              className="btn btn-secondary border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
              onClick={() => {
                setCancelError('');
                setShowCancelModal(true);
              }}
              disabled={cancelling}
            >
              <Ban size={16} />
              {cancelling
                ? 'Cancelling...'
                : 'Cancel Job Card'}
            </button>
          )}
        </div>
      </div>

      {showApprovalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-premium space-y-4"
            onSubmit={handleApprovalSubmit}
          >
            <div>
              <p className="eyebrow">Approval Stage</p>
              <h2 className="text-xl font-black text-slate-950">
                Final Completion & Approval
              </h2>
              <p className="mt-1 text-xs font-semibold text-slate-500">
                Review total quantity, record defective quantities, and enter the rate to fully complete this job card.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">
                  Total Quantity
                </span>
                <input
                  type="text"
                  readOnly
                  className="input bg-slate-100 font-bold text-slate-700"
                  value={job.quantity}
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">
                  Total Defected *
                </span>
                <input
                  autoFocus
                  required
                  type="number"
                  min="0"
                  max={job.quantity}
                  step="1"
                  className="input font-bold text-rose-700"
                  value={approvalForm.defectiveQuantity}
                  onChange={e =>
                    setApprovalForm({
                      ...approvalForm,
                      defectiveQuantity: e.target.value
                    })
                  }
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">
                  Good Quantity
                </span>
                <input
                  type="text"
                  readOnly
                  className="input bg-emerald-50 font-black text-emerald-700"
                  value={Math.max(0, (job.quantity || 0) - Number(approvalForm.defectiveQuantity || 0))}
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">
                  Rate *
                </span>
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="e.g. 150.00"
                  className="input font-bold text-slate-900"
                  value={approvalForm.rate}
                  onChange={e =>
                    setApprovalForm({
                      ...approvalForm,
                      rate: e.target.value
                    })
                  }
                />
              </label>
            </div>

            {approvalError && (
              <p className="rounded-lg bg-rose-50 p-2 text-xs font-bold text-rose-700 border border-rose-200">
                {approvalError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowApprovalModal(false)}
                disabled={approvalSaving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="btn btn-primary bg-emerald-600 hover:bg-emerald-700"
                disabled={approvalSaving}
              >
                {approvalSaving ? 'Submitting...' : 'Submit & Complete'}
              </button>
            </div>
          </form>
        </div>
      )}

      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-lg border border-rose-100 bg-white p-5 shadow-premium">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-rose-50 p-2 text-rose-700 ring-1 ring-rose-100">
                  <Ban size={20} />
                </div>

                <div>
                  <h2 className="text-lg font-black text-slate-950">
                    Cancel Job Card
                  </h2>

                  <p className="mt-1 text-sm font-semibold leading-6 text-slate-500">
                    Job card {job.jobCardNumber} will be marked
                    as cancelled and its number can be used again.
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                onClick={() => setShowCancelModal(false)}
                disabled={cancelling}
                aria-label="Close cancel confirmation"
              >
                <X size={18} />
              </button>
            </div>

            {cancelError && (
              <div className="mt-4 rounded-lg border border-rose-100 bg-rose-50 p-3 text-sm font-bold text-rose-700">
                {cancelError}
              </div>
            )}

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowCancelModal(false)}
                disabled={cancelling}
              >
                Keep Job Card
              </button>

              <button
                type="button"
                className="btn bg-rose-700 text-white shadow-soft shadow-rose-100 hover:bg-rose-800"
                onClick={cancelJob}
                disabled={cancelling}
              >
                <Ban size={16} />

                {cancelling
                  ? 'Cancelling...'
                  : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isCancelled && (
        <div className="rounded-lg border border-rose-100 bg-rose-50 p-4 text-sm font-bold text-rose-700">
          This job card is cancelled.
        </div>
      )}

{isAdmin && (
  <div className="card">
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <h2 className="text-xl font-black">
        Captured Time
      </h2>

      {Number(job.quantity || 1) > 1 && (
        <select
          className="input w-full sm:w-48"
          value={selectedQuantity}
          onChange={e =>
            handleQuantityChange(e.target.value)
          }
        >
          {Array.from(
            {
              length: Number(job.quantity)
            },
            (_, index) => {
              const quantityNumber = index + 1;

              const entry =
                getQuantityEntry(quantityNumber);

              const completed =
                !!entry?.completedAt;

              return (
                <option
                  key={quantityNumber}
                  value={quantityNumber}
                >
                  Quantity {quantityNumber}
                  {completed ? ' ✓' : ''}
                </option>
              );
            }
          )}
        </select>
      )}
    </div>

    {(() => {
      const entry =
        getQuantityEntry(selectedQuantity);

      if (!entry) {
        return (
          <>
            <div className="mb-4 rounded-xl bg-gray-50 p-4 text-sm font-bold text-gray-500">
              Quantity {selectedQuantity} has not been completed yet.
            </div>

            {renderJobCardTimestamps()}
          </>
        );
      }

      return (
        <>
          {/* Quantity completion information */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-green-50 p-3 text-sm font-bold text-green-700">
            <div>
              Quantity {selectedQuantity} completed
              {entry.completedAt
                ? ` on ${new Date(
                    entry.completedAt
                  ).toLocaleString()}`
                : ''}
            </div>
            {entry.isDefective ? (
              <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-black text-rose-700">
                Defective (Rework Required)
              </span>
            ) : (
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-700">
                OK
              </span>
            )}
          </div>

          {renderJobCardTimestamps()}

          {/* Completed By */}
          <div className="mb-4 rounded-xl bg-gray-50 p-3">
            <p className="text-xs font-bold uppercase text-gray-500">
              Completed By
            </p>

            <p className="mt-1 font-bold text-gray-900">
              {entry.completedBy?.name || '-'}
            </p>
          </div>

          {/* Timing */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">

            {/* Setting */}
            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-xs font-bold uppercase text-gray-500">
                Setting Time
              </p>

              <p className="mt-1 text-lg font-black text-gray-900">
                {entry.settingTimeMeanHours ?? 0} hr
              </p>

              <p className="text-xs font-bold text-gray-500">
                {toMinutes(entry.settingTimeMeanHours)}
                {' '}
                minutes
              </p>
            </div>

            {/* Loading */}
            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-xs font-bold uppercase text-gray-500">
                Loading Time
              </p>

              <p className="mt-1 text-lg font-black text-gray-900">
                {entry.loadingTimeMeanHours ?? 0} hr
              </p>

              <p className="text-xs font-bold text-gray-500">
                {toMinutes(entry.loadingTimeMeanHours)}
                {' '}
                minutes
              </p>
            </div>

            {/* Sparking */}
            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-xs font-bold uppercase text-gray-500">
                Sparking Time
              </p>

              <p className="mt-1 text-lg font-black text-gray-900">
                {entry.sparkingTimeMeanHours ?? 0} hr
              </p>

              <p className="text-xs font-bold text-gray-500">
                {toMinutes(entry.sparkingTimeMeanHours)}
                {' '}
                minutes
              </p>
            </div>

          </div>

          {/* ON / OFF values */}
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">

            {/* Setting ON/OFF */}
            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-xs font-bold uppercase text-gray-500">
                Setting On / Off
              </p>

              <p className="mt-1 font-bold text-gray-900">
                ON: {entry.settingTimeOnHours ?? '-'}
                {' | '}
                OFF: {entry.settingTimeOffHours ?? '-'}
              </p>
            </div>

            {/* Loading ON/OFF */}
            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-xs font-bold uppercase text-gray-500">
                Loading On / Off
              </p>

              <p className="mt-1 font-bold text-gray-900">
                ON: {entry.loadingTimeOnHours ?? '-'}
                {' | '}
                OFF: {entry.loadingTimeOffHours ?? '-'}
              </p>
            </div>

            {/* Sparking ON/OFF */}
            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-xs font-bold uppercase text-gray-500">
                Sparking On / Off
              </p>

              <p className="mt-1 font-bold text-gray-900">
                ON: {entry.sparkingTimeOnHours ?? '-'}
                {' | '}
                OFF: {entry.sparkingTimeOffHours ?? '-'}
              </p>
            </div>

          </div>

          {/* Sparking Days */}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">

            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-xs font-bold uppercase text-gray-500">
                Sparking On Days
              </p>

              <p className="mt-1 font-black text-gray-900">
                {entry.sparkingTimeOnDays ?? '-'}
              </p>
            </div>

            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-xs font-bold uppercase text-gray-500">
                Sparking Off Days
              </p>

              <p className="mt-1 font-black text-gray-900">
                {entry.sparkingTimeOffDays ?? '-'}
              </p>
            </div>

          </div>

          {/* Achieved Dimension */}
          <div className="mt-4 rounded-xl bg-gray-50 p-3">
            <p className="text-xs font-bold uppercase text-gray-500">
              Achieved Dimension
            </p>

            <p className="mt-1 font-black text-gray-900">
              {entry.achievedDimension || '-'}
            </p>
          </div>

         {/* Remarks */}
<div className="mt-4 rounded-xl bg-gray-50 p-3">
  <p className="text-xs font-bold uppercase text-gray-500">
    Operator Remarks
  </p>

  <p className="mt-1 font-black text-gray-900">
    {entry.remarks || '-'}
  </p>
</div>

{/* After Image */}
<div className="mt-4 rounded-xl bg-gray-50 p-3">
  <p className="text-xs font-bold uppercase text-gray-500">
    After Image
  </p>

  {entry.afterImageData ? (
    <>
      <img
        src={entry.afterImageData}
        alt={entry.afterImageName || 'After image'}
        className="mt-3 max-h-64 w-auto rounded-lg object-contain ring-1 ring-slate-200"
      />

      {entry.afterImageName && (
        <p className="mt-2 text-sm font-extrabold text-gray-800">
          {entry.afterImageName}
        </p>
      )}

      {entry.afterImageMimeType && (
        <p className="mt-1 text-xs font-bold text-slate-500">
          {entry.afterImageMimeType}
        </p>
      )}
    </>
  ) : (
    <p className="mt-1 font-bold text-gray-500">
      No after image uploaded.
    </p>
  )}
</div>



          {/* Approved Information */}
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">

            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-xs font-bold uppercase text-gray-500">
                Approved By
              </p>

              <p className="mt-1 font-bold text-gray-900">
                {job.approvedBy?.name || '-'}
              </p>
            </div>

            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-xs font-bold uppercase text-gray-500">
                Approved Date
              </p>

              <p className="mt-1 font-bold text-gray-900">
                {job.approvedAt
                  ? new Date(
                      job.approvedAt
                    ).toLocaleDateString()
                  : '-'}
              </p>
            </div>

            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-xs font-bold uppercase text-gray-500">
                Approved Time
              </p>

              <p className="mt-1 font-bold text-gray-900">
                {job.approvedAt
                  ? new Date(
                      job.approvedAt
                    ).toLocaleTimeString()
                  : '-'}
              </p>
            </div>

          </div>
        </>
      );
    })()}
  </div>
)}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-xl font-black">
              Job Details
            </h2>

            {!isReadOnly && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={openEdit}
              >
                {editing ? 'Cancel' : 'Edit'}
              </button>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              [
                'Created Date & Time',
                new Date(
                  job.date || job.createdAt
                ).toLocaleString()
              ],
              [
                'Item / Raw Material',
                job.item?.itemName
              ],
              [
                'Drawing No',
                job.drawingNumber
              ],
              [
                'Thickness',
                job.thickness
              ],
              [
                'Cutting Thickness',
                job.cuttingThickness
              ],
              [
                'Quantity',
                job.quantity
              ],
              ...(job.status === 'COMPLETED' ? [
                [
                  'Defective Qty',
                  job.defectiveQuantity || 0
                ],
                [
                  'Good Qty',
                  Math.max(0, (job.quantity || 0) - (job.defectiveQuantity || 0))
                ]
              ] : []),
              ...(job.parentJobCardId ? [
                [
                  'Rework of Job Card',
                  job.parentJobCard?.jobCardNumber || job.parentJobCardId
                ]
              ] : []),
              ...(job.isReworkResolved ? [
                [
                  'Rework Status',
                  'Resolved'
                ]
              ] : []),
              [
                'Program No',
                job.programNumber
              ],
              [
                'DC Number',
                job.dcNumber
              ],
              [
                'DC Date',
                job.dcDate
                  ? new Date(
                      job.dcDate
                    ).toLocaleDateString()
                  : ''
              ],
              [
                'PO Number',
                job.purchaseOrderNumber
              ],
              [
                'PO Date',
                job.purchaseOrderDate
                  ? new Date(
                      job.purchaseOrderDate
                    ).toLocaleDateString()
                  : ''
              ],
              [
                'Path Length',
                job.pathLength
              ],
              [
                'Machine',
                job.machine
                  ? `${job.machine.number} - ${job.machine.name}`
                  : '-'
              ],
              [
                'Operator',
                job.assignedOperator?.name
              ],
              ...(!isAdmin
                ? [
                    [
                      'Achieved Dimension',
                      job.achievedDimension
                    ]
                  ]
                : [])
            ].map(([k, v]) => (
              <div
                key={k}
                className="rounded-xl bg-gray-50 p-3"
              >
                <p className="text-xs font-bold uppercase text-gray-500">
                  {k}
                </p>

                <p className="font-bold text-gray-900">
                  {v || '-'}
                </p>
              </div>
            ))}
          </div>

          {isAdmin && job.rate != null && (
            <div className="mt-4 rounded-xl bg-green-50 border border-green-100 p-4">
              <p className="text-xs font-bold uppercase text-green-700">
                Rate
              </p>

              <p className="mt-1 text-lg font-black text-green-950">
                ₹ {Number(job.rate).toFixed(2)}
              </p>
            </div>
          )}

          <div className="mt-4 rounded-xl bg-blue-50 p-4">
            <p className="text-xs font-bold uppercase text-blue-700">
              Instructions
            </p>

            <p className="mt-1 text-sm text-blue-950">
              {job.instructions ||
                'No instructions added.'}
            </p>
          </div>

          {job.imageData && (
            <div className="mt-4 rounded-xl bg-gray-50 p-4">
              <p className="text-xs font-bold uppercase text-gray-500">
                Job Image
              </p>

              <img
                src={job.imageData}
                alt={job.imageName || 'Job card'}
                className="mt-3 max-h-96 rounded-lg object-contain ring-1 ring-slate-200"
              />

              {job.imageName && (
                <p className="mt-2 text-sm font-bold text-gray-700">
                  {job.imageName}
                </p>
              )}
            </div>
          )}
        </div>

        {canOperatorComplete && (
          <div className="card">
<div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
  <h2 className="text-xl font-black">
    Operator Entry
  </h2>

  {Number(job.quantity || 1) > 1 && (
    <select
      className="input w-full sm:w-48"
      value={selectedQuantity}
      onChange={e =>
        handleQuantityChange(
          e.target.value
        )
      }
    >
      {Array.from(
        {
          length: Number(job.quantity)
        },
        (_, index) => {
          const quantityNumber =
            index + 1;

          const completed =
            job.quantityEntries?.some(
              entry =>
                entry.quantityNumber ===
                  quantityNumber &&
                entry.completedAt
            );

          return (
            <option
              key={quantityNumber}
              value={quantityNumber}
            >
              Quantity {quantityNumber}
              {completed
                ? ' ✓'
                : ''}
            </option>
          );
        }
      )}
    </select>
  )}
</div>


{getQuantityEntry(selectedQuantity)?.completedAt && (
  <div className="mb-4 rounded-lg bg-green-50 p-3 text-sm font-bold text-green-700">
    Quantity {selectedQuantity} is already completed.
  </div>
)}

            <div className="space-y-3">
              {[
                ['setting', 'Setting'],
                ['loading', 'Loading'],
                ['sparking', 'Sparking']
              ].map(([key, label]) => {
                const onField =
                  `${key}TimeOnHours`;

                const offField =
                  `${key}TimeOffHours`;

                const meanField =
                  `${key}TimeMeanHours`;

                const minutes =
                  toMinutes(form[meanField]);

                const isSparking =
                  key === 'sparking';

                return (
                  <div
                    key={key}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-3"
                  >
                    <p className="mb-2 text-xs font-extrabold uppercase tracking-wide text-slate-500">
                      {label} time
                      {isSparking && (
                        <span className="ml-2 text-slate-400">
                          (Optional)
                        </span>
                      )}
                    </p>

                    <div className="grid gap-2 sm:grid-cols-3">
                      <label className="block">
                        <span className="mb-1 block text-[11px] font-extrabold uppercase text-slate-400">
                          On
                        </span>

                        <input
                          className="input"
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="15.40"
                          value={form[onField]}
                          onChange={e =>
                            setTimingValue(
                              onField,
                              e.target.value,
                              key
                            )
                          }
                        />
                      </label>

                      <label className="block">
                        <span className="mb-1 block text-[11px] font-extrabold uppercase text-slate-400">
                          Off
                        </span>

                        <input
                          className="input"
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="15.65"
                          value={form[offField]}
                          onChange={e =>
                            setTimingValue(
                              offField,
                              e.target.value,
                              key
                            )
                          }
                        />
                      </label>

                      <label className="block">
                        <span className="mb-1 block text-[11px] font-extrabold uppercase text-slate-400">
                          Mean
                        </span>

                        <input
                          className={`input ${
                            isSparking
                              ? 'bg-white'
                              : 'bg-white/70'
                          }`}
                          type="number"
                          min="0"
                          step="0.01"
                          value={form[meanField]}
                          readOnly={!isSparking}
                          onChange={isSparking
                            ? e =>
                                setTimingValue(
                                  meanField,
                                  e.target.value,
                                  key
                                )
                            : undefined}
                        />
                      </label>
                    </div>

                    {isSparking ? (
                      <>
                        {/* Time difference is shown directly below ON / OFF / MEAN. */}
                        {form[meanField] !== '' &&
                          form[meanField] !== null &&
                          form[meanField] !== undefined && (
                            <p className="mt-2 text-sm font-extrabold text-slate-700">
                              {form[meanField]}
                              {' '}
                              hours
                              {' '}
                              ({minutes} minutes)
                            </p>
                          )}

                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          <label className="block">
                            <span className="mb-1 block text-[11px] font-extrabold uppercase text-slate-400">
                              On days
                            </span>

                            <input
                              className="input"
                              type="number"
                              min="0"
                              step="1"
                              placeholder="0"
                              value={form.sparkingTimeOnDays}
                              onChange={e =>
                                setTimingValue(
                                  'sparkingTimeOnDays',
                                  e.target.value,
                                  key
                                )
                              }
                            />
                          </label>

                          <label className="block">
                            <span className="mb-1 block text-[11px] font-extrabold uppercase text-slate-400">
                              Off days
                            </span>

                            <input
                              className="input"
                              type="number"
                              min="0"
                              step="1"
                              placeholder="0"
                              value={form.sparkingTimeOffDays}
                              onChange={e =>
                                setTimingValue(
                                  'sparkingTimeOffDays',
                                  e.target.value,
                                  key
                                )
                              }
                            />
                          </label>
                        </div>

                        {/* Days difference is shown directly below ON DAYS / OFF DAYS. */}
                        {sparkingDaysDifference(form) !== '' && (
                          <div className="mt-2">
                            <p className="text-sm font-extrabold text-slate-700">
                              {sparkingDaysDifference(form)} days
                            </p>

                            <p className="text-sm font-extrabold text-slate-700">
                              {sparkingDaysDifference(form) * 24} hours (
                              {sparkingDaysDifference(form) * 24 * 60} minutes)
                            </p>
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="mt-2 text-sm font-extrabold text-slate-700">
                        {form[meanField] || 0}
                        {' '}
                        hours
                        {' '}
                        ({minutes} minutes)
                      </p>
                    )}
                  </div>
                );
              })}

              {/* After Image */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="mb-2 text-xs font-extrabold uppercase tracking-wide text-slate-500">
                  After Image
                </p>

               {form.afterImageData ? (
  <div className="flex flex-col gap-3">
    <img
      src={form.afterImageData}
      alt={form.afterImageName || 'After image'}
      className="h-28 w-28 rounded-lg object-cover ring-1 ring-slate-200"
    />

    <div className="min-w-0">
      <p className="truncate text-sm font-extrabold text-slate-800">
        {form.afterImageName || 'Uploaded image'}
      </p>

      <p className="mt-1 text-xs font-bold text-slate-500">
        {form.afterImageMimeType || 'Image'}
      </p>
    </div>

    <button
      type="button"
      className="btn btn-secondary w-fit"
      onClick={removeAfterImage}
    >
      <X size={16} />
      Remove
    </button>
  </div>
) : (
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-white px-4 py-6 text-sm font-extrabold text-primary-700 ring-1 ring-slate-200 hover:bg-slate-50">
                    <ImagePlus size={18} />
                    Upload After Image

                    <input
                      className="hidden"
                      type="file"
                      accept="image/*"
                      onChange={e =>
                        handleAfterImage(
                          e.target.files?.[0]
                        )
                      }
                    />
                  </label>
                )}
              </div>

              {/* Achieved Dimension */}
              <input
                className="input"
                placeholder="Achieved dimension"
                value={form.achievedDimension}
                onChange={e => {
                  ensureJobStarted();
                  setForm({
                    ...form,
                    achievedDimension: e.target.value
                  });
                }}
              />

              {/* Remarks */}
              <textarea
                className="input min-h-24"
                placeholder="Remarks"
                value={form.remarks}
                onChange={e => {
                  ensureJobStarted();
                  setForm({
                    ...form,
                    remarks: e.target.value
                  });
                }}
              />

              <div className="flex items-center gap-2 pt-1 pb-1">
                <input
                  id="apply-to-all-checkbox"
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 cursor-pointer"
                  checked={applyToAll}
                  onChange={handleApplyToAllChange}
                />
                <label
                  htmlFor="apply-to-all-checkbox"
                  className="cursor-pointer select-none text-sm font-bold text-slate-700"
                >
                  Apply these values to all quantities
                </label>
              </div>

              {operatorMessage && (
                <div className="rounded-lg bg-green-50 p-3 text-sm font-bold text-green-700">
                  {operatorMessage}
                </div>
              )}

              {operatorError && (
                <div className="rounded-lg bg-red-50 p-3 text-sm font-bold text-red-700">
                  {operatorError}
                </div>
              )}

              <button
                onClick={handleOperatorSubmit}
                disabled={
                  operatorSaving ||
                  (applyToAll
                    ? getEligibleQuantities().length === 0
                    : !!getQuantityEntry(selectedQuantity)?.completedAt)
                }
                className="btn btn-primary w-full disabled:cursor-not-allowed disabled:opacity-50"
              >
                Complete Quantity {selectedQuantity}
              </button>
            </div>
          </div>
        )}
      </div>

      {editing &&
        !isReadOnly &&
        editForm && (
          <form
            ref={editSectionRef}
            onSubmit={saveEdit}
            className="card scroll-mt-6 grid gap-4 md:grid-cols-2"
          >
            <h2 className="section-title md:col-span-2">
              Edit Job Card Details
            </h2>

            <label className="block">
              <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">
                Item / Raw material
              </span>

              <select
                ref={firstEditFieldRef}
                required
                className="input"
                value={editForm.itemId}
                onChange={e =>
                  selectEditItem(e.target.value)
                }
              >
                <option value="">
                  Select item
                </option>

                {items.map(item => (
                  <option
                    key={item.id}
                    value={item.id}
                  >
                    {item.itemName}
                    {item.itemCode
                      ? ` (${item.itemCode})`
                      : ''}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">
                Customer
              </span>

              <select
                className="input"
                value={editForm.customerId || ''}
                onChange={e =>
                  setEditForm({
                    ...editForm,
                    customerId: e.target.value
                  })
                }
              >
                <option value="">
                  No customer
                </option>

                {customers.map(customer => (
                  <option
                    key={customer.id}
                    value={customer.id}
                  >
                    {customer.name}
                  </option>
                ))}
              </select>
            </label>

            {[
              ['drawingNumber', 'Drawing number'],
              ['programNumber', 'Program'],
              ['thickness', 'Thickness'],
              ['cuttingThickness', 'Cutting thickness']
            ].map(([key, label]) => (
              <label
                key={key}
                className="block"
              >
                <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">
                  {label}
                </span>

                <input
                  className="input"
                  value={editForm[key]}
                  onChange={e =>
                    setEditForm({
                      ...editForm,
                      [key]: e.target.value
                    })
                  }
                />
              </label>
            ))}

            <label className="block">
              <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">
                Quantity
              </span>

              <input
                className="input"
                type="number"
                min="1"
                value={editForm.quantity}
                onChange={e =>
                  setEditForm({
                    ...editForm,
                    quantity: e.target.value
                  })
                }
              />
            </label>

            {[
              ['dcNumber', 'DC Number', 'text'],
              ['dcDate', 'DC Date', 'date'],
              [
                'purchaseOrderNumber',
                'PO Number',
                'text'
              ],
              [
                'purchaseOrderDate',
                'PO Date',
                'date'
              ],
              [
                'pathLength',
                'Path Length',
                'number',
                '0.0001'
              ]
            ].map(([key, label, type, step]) => (
              <label
                key={key}
                className="block"
              >
                <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">
                  {label}
                </span>

                <input
                  type={type}
                  step={step}
                  className="input"
                  value={editForm[key]}
                  onChange={e =>
                    setEditForm({
                      ...editForm,
                      [key]: e.target.value
                    })
                  }
                />
              </label>
            ))}

            <div className="md:col-span-2">
              <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">
                Job image
              </span>

              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
                {editForm.imageData
                  ? (
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                      <img
                        src={editForm.imageData}
                        alt={
                          editForm.imageName ||
                          'Job card upload'
                        }
                        className="h-28 w-28 rounded-lg object-cover ring-1 ring-slate-200"
                      />

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-extrabold text-slate-800">
                          {editForm.imageName ||
                            'Uploaded image'}
                        </p>

                        <p className="mt-1 text-xs font-bold text-slate-500">
                          {editForm.imageMimeType ||
                            'Image'}
                        </p>
                      </div>

                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={removeEditImage}
                      >
                        <X size={16} />
                        Remove
                      </button>
                    </div>
                  )
                  : (
                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-white px-4 py-6 text-sm font-extrabold text-primary-700 ring-1 ring-slate-200 hover:bg-slate-50">
                      <ImagePlus size={18} />
                      Upload image

                      <input
                        className="hidden"
                        type="file"
                        accept="image/*"
                        onChange={e =>
                          handleEditImage(
                            e.target.files?.[0]
                          )
                        }
                      />
                    </label>
                  )}
              </div>
            </div>

            <textarea
              className="input min-h-24 md:col-span-2"
              placeholder="Job instructions"
              value={editForm.instructions}
              onChange={e =>
                setEditForm({
                  ...editForm,
                  instructions: e.target.value
                })
              }
            />

            <textarea
              className="input min-h-24 md:col-span-2"
              placeholder="Remarks"
              value={editForm.remarks}
              onChange={e =>
                setEditForm({
                  ...editForm,
                  remarks: e.target.value
                })
              }
            />

            <button className="btn btn-primary md:col-span-2">
              Save Changes
            </button>
          </form>
        )}

{!isAdmin && (
  <div className="card">

    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

      <h2 className="text-xl font-black">
        Captured Time
      </h2>

      {Number(job.quantity || 1) > 1 && (
        <select
          className="input w-full sm:w-48"
          value={selectedQuantity}
          onChange={e =>
            handleQuantityChange(
              e.target.value
            )
          }
        >
          {Array.from(
            {
              length: Number(job.quantity)
            },
            (_, index) => {
              const quantityNumber =
                index + 1;

              const completed =
                job.quantityEntries?.some(
                  entry =>
                    entry.quantityNumber ===
                      quantityNumber &&
                    entry.completedAt
                );

              return (
                <option
                  key={quantityNumber}
                  value={quantityNumber}
                >
                  Quantity {quantityNumber}
                  {completed
                    ? ' ✓'
                    : ''}
                </option>
              );
            }
          )}
        </select>
      )}

    </div>


    {(() => {
      const entry =
        getQuantityEntry(
          selectedQuantity
        );

      if (!entry) {
        return (
          <>
            <div className="mb-4 rounded-xl bg-gray-50 p-4 text-sm font-bold text-gray-500">
              Quantity {selectedQuantity} has not been completed yet.
            </div>

            {renderJobCardTimestamps()}
          </>
        );
      }

      return (
        <>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-green-50 p-3 text-sm font-bold text-green-700">
            <div>
              Quantity {selectedQuantity} completed
              {entry.completedAt
                ? ` on ${new Date(
                    entry.completedAt
                  ).toLocaleString()}`
                : ''}
            </div>
            {entry.isDefective ? (
              <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-black text-rose-700">
                Defective (Rework Required)
              </span>
            ) : (
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-700">
                OK
              </span>
            )}
          </div>

          {renderJobCardTimestamps()}


          <div className="grid gap-3 md:grid-cols-3">

            {[
              [
                'Setting',
                entry.settingTimeMeanHours
              ],

              [
                'Loading',
                entry.loadingTimeMeanHours
              ],

              [
                'Sparking',
                entry.sparkingTimeMeanHours
              ]
            ].map(
              ([label, value]) => (
                <div
                  key={label}
                  className="rounded-xl bg-gray-50 p-3 text-sm"
                >
                  <p className="text-xs font-bold uppercase text-gray-500">
                    {label}
                  </p>

                  <p className="mt-1 text-lg font-black text-gray-900">
                    {value ?? 0} hr
                  </p>

                  <p className="text-xs font-bold text-gray-500">
                    {toMinutes(value)}
                    {' '}
                    minutes
                  </p>
                </div>
              )
            )}

          </div>


          <div className="mt-3 grid gap-3 md:grid-cols-2">

            <div className="rounded-xl bg-gray-50 p-3 text-sm">
              <p className="text-xs font-bold uppercase text-gray-500">
                Sparking on days
              </p>

              <p className="mt-1 font-black text-gray-900">
                {entry.sparkingTimeOnDays ??
                  '-'}
              </p>
            </div>


            <div className="rounded-xl bg-gray-50 p-3 text-sm">
              <p className="text-xs font-bold uppercase text-gray-500">
                Sparking off days
              </p>

              <p className="mt-1 font-black text-gray-900">
                {entry.sparkingTimeOffDays ??
                  '-'}
              </p>
            </div>

          </div>

{entry.afterImageData && (
  <div className="mt-3 rounded-xl bg-gray-50 p-3 text-sm">
    <p className="text-xs font-bold uppercase text-gray-500">
      After Image
    </p>

    <img
      src={entry.afterImageData}
      alt={entry.afterImageName || 'After image'}
      className="mt-3 max-h-64 w-auto rounded-lg object-contain ring-1 ring-slate-200"
    />

    {entry.afterImageName && (
      <p className="mt-2 text-sm font-extrabold text-gray-800">
        {entry.afterImageName}
      </p>
    )}
  </div>
)}

          {entry.achievedDimension && (
            <div className="mt-3 rounded-xl bg-gray-50 p-3 text-sm">
              <p className="text-xs font-bold uppercase text-gray-500">
                Achieved dimension
              </p>

              <p className="mt-1 font-black text-gray-900">
                {entry.achievedDimension}
              </p>
            </div>
          )}


          {entry.remarks && (
            <div className="mt-3 rounded-xl bg-gray-50 p-3 text-sm">
              <p className="text-xs font-bold uppercase text-gray-500">
                Remarks
              </p>

              <p className="mt-1 font-black text-gray-900">
                {entry.remarks}
              </p>
            </div>
          )}

        </>
      );
    })()}

  </div>
)}
    </div>
  );
}