import React, { useEffect, useState } from 'react';
import { User, CheckCircle, Clock, Edit, Eye, FileText, Film, Image as ImageIcon, Mail, Phone, ChevronDown, ChevronUp, Calendar, UserCheck, Timer, AlertCircle, Hash, Paperclip, ClockCheck, Inbox, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getTopicContent, handleRenderStar } from '../../../hooks/useGrievanceTable';
import { ConfirmationStatusBadge, WinnerStatusBadge, isGrievanceWinner } from '../../GrievanceStatusBadges';
import { getAttachmentSummaryType, parseAttachmentPaths } from '../../../lib/fileUtils';

const handleStatus = (data, t) => {
    if(!data) return <></>;
    const { label, className, icon } = getTopicContent(data.TOPIC, t);

    return (
        <span className={className}>
            {icon}
            {label}
        </span>
    );
};

const PraiseCard = ({
    data,
    onOpenImageDialog,
    onOpenRatePanel,
    onOpenFeedbackDialog,
    factoryWinnersInfo = { factoryStatus: {} },
    selectedJudgeWinners = {},
    onSelectJudgeWinner,
}) => {

    const { t } = useTranslation();

    const [isExpanded, setIsExpanded] = useState(false);
    
    // Descriptions
    const description = data.REASON;
    const isLongDescription = description.length > 80;
    const truncatedDescription = isLongDescription && !isExpanded
        ? description.substring(0, 80) + '...'
        : description;

    useEffect(() => {
        if(!data) return;

    },[data])

    return (
        <div className={`rounded-2xl overflow-hidden transition-all duration-200 mb-4 ${isGrievanceWinner(data.WINNER_YN)
            ? 'border-2 border-amber-400 bg-amber-50/60 dark:bg-amber-950/20 shadow-md shadow-amber-200/50 dark:shadow-amber-900/20'
            : 'bg-white dark:bg-gray-900/50 border border-gray-100 dark:border-gray-800 shadow-sm'}`}>
            {/* 1. Header: ID & Status */}
            <div className="px-4 py-3 flex items-start justify-between gap-3 border-b border-gray-50 dark:border-gray-800/50 bg-gray-50/30 dark:bg-white/5">
                <div className="flex items-center justify-center gap-1 font-bold text-sm text-emerald-700 dark:text-emerald-400 whitespace-nowrap tabular-nums">
                    {handleRenderStar(data.PRAISE_ID, data.RATE, onOpenRatePanel
                        ? (_, star) => onOpenRatePanel(data.PRAISE_ID, String(data.CONFIRM_YN).toUpperCase() === 'Y' ? data.RATE : star, data)
                        : null)}
                </div>
                
                <div className="flex justify-center">
                    {handleStatus(data,t)}
                </div>
            </div>
            <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-gray-100 dark:border-gray-800/50">
                <div className="flex items-center gap-2">
                    <ConfirmationStatusBadge value={data.CONFIRM_YN} />
                    {isGrievanceWinner(data.WINNER_YN) && <WinnerStatusBadge value={data.WINNER_YN} />}
                </div>
                {String(data.EMAIL ?? data.email ?? '').trim() !== '' && (
                    <button
                        type="button"
                        onClick={() => onOpenFeedbackDialog && onOpenFeedbackDialog(data)}
                        className="relative inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white shadow-sm shadow-indigo-500/25 transition-all whitespace-nowrap cursor-pointer shrink-0"
                        title={String(data.EMAIL ?? data.email ?? '').trim()}
                    >
                        <Mail className="h-3 w-3" />
                        <span>{t('grievance_feedback')}</span>
                        {Number(data.EMAIL_SEND_COUNT ?? data.email_send_count ?? 0) > 0 && (
                            <span className="absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center shadow-sm ring-2 ring-white dark:ring-slate-900 tabular-nums">
                                {Number(data.EMAIL_SEND_COUNT ?? data.email_send_count ?? 0)}
                            </span>
                        )}
                    </button>
                )}
            </div>

            {/* 2. User Info */}
            <div className="px-4 py-3 pb-0">
                <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center text-white shadow-sm shrink-0">
                        <User className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                            <h4 className="font-bold text-gray-900 dark:text-gray-100 truncate">
                                {data.EMP_NM || 'Người dùng'}
                            </h4>
                        </div>
                        
                        {data.EMP_ID && (
                            <div className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300">
                                <Phone className="h-3 w-3" />
                                <span>{data.EMP_ID}</span>
                            </div>
                        )}
                        
                        <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs text-gray-700 dark:text-gray-400 truncate font-semibold">
                                {data.DEPT_NM || 'Không có bộ phận'}
                            </span>
                            <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                String(data.DEPT_NM || '').toUpperCase().includes('VJ3')
                                    ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300 border border-purple-200 dark:border-purple-800'
                                    : 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                            }`}>
                                {String(data.DEPT_NM || '').toUpperCase().includes('VJ3') ? 'VJ3' : 'VJ'}
                            </span>
                        </div>
                    </div>

                        {/* User Upload Attachment Indicator */}
                        {(() => {
                            const attachmentPaths = parseAttachmentPaths(data.FILE_PATH);
                            if (attachmentPaths.length === 0) return null;
                            const summaryType = getAttachmentSummaryType(data.FILE_PATH);
                            const AttachmentIcon =
                                summaryType === 'video'
                                    ? Film
                                    : summaryType === 'document'
                                      ? FileText
                                      : summaryType === 'mixed'
                                        ? Paperclip
                                        : ImageIcon;
                            const colorClass =
                                summaryType === 'video'
                                    ? 'bg-violet-50 border-violet-200/80 text-violet-600 hover:bg-violet-100 dark:bg-violet-900/30 dark:border-violet-800/60 dark:text-violet-300'
                                    : summaryType === 'document'
                                      ? 'bg-amber-50 border-amber-200/80 text-amber-600 hover:bg-amber-100 dark:bg-amber-900/30 dark:border-amber-800/60 dark:text-amber-300'
                                      : summaryType === 'mixed'
                                        ? 'bg-teal-50 border-teal-200/80 text-teal-600 hover:bg-teal-100 dark:bg-teal-900/30 dark:border-teal-800/60 dark:text-teal-300'
                                        : 'bg-sky-50 border-sky-200/80 text-sky-600 hover:bg-sky-100 dark:bg-sky-900/30 dark:border-sky-800/60 dark:text-sky-300';

                            return (
                                <button
                                    type="button"
                                    className={`relative flex items-center justify-center gap-1 h-10 min-w-[40px] px-2.5 rounded-xl border shadow-xs shrink-0 active:scale-95 transition-all cursor-pointer ${colorClass}`}
                                    title={`View attachments (${attachmentPaths.length})`}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (onOpenImageDialog) {
                                            onOpenImageDialog(data.FILE_PATH);
                                        }
                                    }}
                                >
                                    <AttachmentIcon className="h-4 w-4 shrink-0" />
                                    {attachmentPaths.length > 1 && (
                                        <span className="text-[11px] font-bold leading-none tabular-nums">
                                            {attachmentPaths.length}
                                        </span>
                                    )}
                                </button>
                            );
                        })()}
                </div>
            </div>

            {/* 3. Description & Timeline */}
            <div className="px-4 py-3 space-y-4">
                {/* Description Box */}
                <div className="relative bg-gray-50/80 dark:bg-gray-800/50 rounded-xl p-3 border border-gray-100 dark:border-gray-700/50">
                    <div className="flex items-start gap-2">
                        <div className="mt-0.5 shrink-0 text-gray-400">
                            <AlertCircle className="h-4 w-4" />
                        </div>
                        <div className="flex-1">
                            <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                                {truncatedDescription}
                            </p>
                            {isLongDescription && (
                                <button 
                                    onClick={() => setIsExpanded(!isExpanded)}
                                    className="inline-flex items-center gap-1 mt-1 text-xs font-bold text-blue-600 dark:text-blue-400"
                                >
                                    {isExpanded ? (
                                        <>Thu gọn <ChevronUp className="h-3 w-3" /></>
                                    ) : (
                                        <>Xem thêm <ChevronDown className="h-3 w-3" /></>
                                    )}
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Timeline Grid */}
                <div className="grid grid-cols-2 gap-3">
                    <TimelineItem 
                        icon={Calendar} 
                        label={t('meeting_room_date')} 
                        value={data.PRAISE_DATE} 
                        color="text-blue-500"
                        bg="bg-blue-50 dark:bg-blue-900/20"
                    />
                    <TimelineItem 
                        icon={UserCheck} 
                        label={t('praised_person')} 
                        value={data.RECIPIENT} 
                        color="text-purple-500"
                        bg="bg-purple-50 dark:bg-purple-900/20"
                    />
                    <div className="flex items-center justify-between p-2 rounded-xl border border-gray-100 dark:border-gray-700/50 bg-white dark:bg-gray-800 col-span-2 sm:col-span-1">
                        <div className="flex items-center gap-2 min-w-0">
                            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-500 shrink-0">
                                <CheckCircle className="h-4 w-4" />
                            </div>
                            <div className="flex flex-col min-w-0">
                                <span className="text-[10px] uppercase font-bold text-gray-400">{t('evaluator') || 'Người đánh giá'}</span>
                                <span className="text-[13px] font-semibold text-gray-900 dark:text-gray-100 truncate">
                                    {data.RATE_USER_NM || 'Chưa đánh giá'}
                                </span>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => onOpenRatePanel && onOpenRatePanel(data.PRAISE_ID, data.RATE, data)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 active:scale-95 text-white shadow-sm shadow-blue-500/25 transition-all whitespace-nowrap cursor-pointer shrink-0 ml-2"
                        >
                            {String(data.CONFIRM_YN).toUpperCase() === 'Y'
                                ? <Eye className="h-3 w-3" />
                                : <Star className="h-3 w-3 fill-amber-300 text-amber-300" />}
                            <span>{Number(data.NUM_RATE ?? data.num_rate ?? 0)} {t('evaluator') || 'Evaluator'}</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Sub-component for Timeline Item
const TimelineItem = ({ icon: Icon, label, value, color, bg }) => (
    <div className="flex items-center gap-2 p-2 rounded-xl border border-gray-100 dark:border-gray-700/50 bg-white dark:bg-gray-800">
        <div className={`p-2 rounded-lg ${bg} ${color} shrink-0`}>
            <Icon className="h-4 w-4" />
        </div>
        <div className="flex flex-col min-w-0">
            <span className="text-[10px] uppercase font-bold text-gray-400">{label}</span>
            <span className="text-[13px] font-semibold text-gray-900 dark:text-gray-100 truncate md:whitespace-normal">
                {value}
            </span>
        </div>
    </div>
);

export default PraiseCard;
